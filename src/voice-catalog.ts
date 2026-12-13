/**
 * Provider voice catalogs for the panel picker.
 *
 * Fish Audio publishes its voice library at `api.fish.audio/model` without
 * authentication, and OpenRouter forwards a Fish voice reference id verbatim as
 * the speech `voice` field — so a channel pointing at Fish (directly or through
 * OpenRouter) can offer a real picker instead of a free-text id.
 */

import type { CatalogVoice } from './protocol.ts'

const FISH_CATALOG = 'https://api.fish.audio/model'
const CACHE_TTL_MS = 10 * 60 * 1000

interface CacheEntry {
  at: number
  voices: CatalogVoice[]
}

const cache = new Map<string, CacheEntry>()

/** Whether this channel can serve a voice catalog, and from where. */
export function voiceCatalogSource(apiUrl: string): 'fish' | undefined {
  const url = apiUrl.toLowerCase()
  if (url.includes('fish.audio')) return 'fish'
  // OpenRouter fronts Fish Audio; its speech `voice` is a Fish reference id.
  if (url.includes('openrouter.ai')) return 'fish'
  return undefined
}

/** Project Fish's model list payload onto catalog entries (pure). */
export function mapFishVoices(payload: unknown): CatalogVoice[] {
  const items = (payload as { items?: unknown } | null)?.items
  if (!Array.isArray(items)) return []
  const out: CatalogVoice[] = []
  const seen = new Set<string>()
  for (const item of items) {
    if (item === null || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const id = typeof record._id === 'string' ? record._id.trim() : ''
    if (id === '' || seen.has(id)) continue
    seen.add(id)
    const title = typeof record.title === 'string' && record.title.trim() !== '' ? record.title.trim() : id
    const languages = Array.isArray(record.languages)
      ? record.languages.filter((value): value is string => typeof value === 'string')
      : []
    const tags = Array.isArray(record.tags) ? record.tags.filter((value): value is string => typeof value === 'string') : []
    const gender = tags.includes('female') ? 'female' : tags.includes('male') ? 'male' : ''
    out.push({ id, title, languages, gender })
  }
  return out
}

/**
 * Read the Fish Audio voice catalog, cached per query for ten minutes.
 * @param options - language filter (ISO 639-1) and page size.
 * @returns catalog entries, newest-usable first; an empty array on any failure.
 */
export async function fetchFishVoices(
  options: { language?: string; limit?: number } = {},
  fetchImpl: typeof fetch = fetch,
): Promise<CatalogVoice[]> {
  const language = (options.language ?? '').trim()
  const limit = Math.min(Math.max(options.limit ?? 120, 1), 200)
  const key = `${language}:${limit}`
  const cached = cache.get(key)
  if (cached !== undefined && Date.now() - cached.at < CACHE_TTL_MS) return cached.voices

  // The provider caps page_size at 100 (a larger value answers HTTP 422), so
  // walk the list page by page until the requested size is reached.
  const PAGE_SIZE = 100
  const voices: CatalogVoice[] = []
  try {
    for (let offset = 0; voices.length < limit; offset += PAGE_SIZE) {
      const url = new URL(FISH_CATALOG)
      url.searchParams.set('page_size', String(Math.min(PAGE_SIZE, limit - voices.length)))
      url.searchParams.set('offset', String(offset))
      url.searchParams.set('sort_by', 'task_count')
      if (language !== '') url.searchParams.set('language', language)
      const response = await fetchImpl(url, {
        signal: AbortSignal.timeout(8000),
        headers: { accept: 'application/json' },
      })
      if (!response.ok) break
      const page = mapFishVoices(await response.json() as unknown)
      if (page.length === 0) break
      voices.push(...page)
      if (page.length < PAGE_SIZE) break
    }
    if (voices.length > 0) cache.set(key, { at: Date.now(), voices })
    return voices
  } catch {
    return []
  }
}
