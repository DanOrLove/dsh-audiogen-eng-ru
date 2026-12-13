/**
 * Recommend voices from a requirement description (prompt): reuse the agent default model
 * (agent-default-model, the same mechanism as prompt enhance) to pick the top-k from the candidate pool with reasons.
 *
 * Like prompt enhance, no extra API key is needed; every recommended voice_id must actually
 * exist in the candidate pool (anti-hallucination), and invented ids are dropped (see parseVoiceRecommendations).
 */

import type { VendorVoiceEntry } from './voice-manager.ts'
import { AudioGenError } from './audio-engine.ts'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import type { VoiceRecommendRecord } from './protocol.ts'

/** Recommendation record cap (the oldest is evicted; new records are always inserted first). */
const RECORD_LIMIT = 50

// -------------------------------------------------------------- record store

function recommendStorePath(): string {
  return path.join(process.env.DSH_HOME ?? path.join(os.homedir(), '.dsh'), 'dsh-audiogen', 'voice-recommends.json')
}

interface RecommendStore {
  version: number
  updatedAt: string
  entries: VoiceRecommendRecord[]
}

async function loadRecommendStore(): Promise<RecommendStore> {
  try {
    const text = await readFile(recommendStorePath(), 'utf-8')
    const payload = JSON.parse(text) as Partial<RecommendStore> | undefined
    if (typeof payload === 'object' && payload !== null && Array.isArray(payload.entries)) {
      return { version: 1, updatedAt: String(payload.updatedAt ?? ''), entries: payload.entries }
    }
  } catch {
    // File missing or corrupt: rebuild an empty store.
  }
  return { version: 1, updatedAt: new Date().toISOString(), entries: [] }
}

/** Append one AI recommendation record (best-effort: a failure must not block returning the result). */
export async function appendVoiceRecommendRecord(record: Omit<VoiceRecommendRecord, 'id' | 'createdAt'>): Promise<VoiceRecommendRecord> {
  const stored: VoiceRecommendRecord = {
    id: randomUUID(),
    createdAt: Date.now(),
    ...record,
  }
  try {
    const store = await loadRecommendStore()
    store.entries = [stored, ...store.entries.filter(entry => entry.id !== stored.id)].slice(0, RECORD_LIMIT)
    store.updatedAt = new Date().toISOString()
    const file = recommendStorePath()
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, JSON.stringify(store, null, 2) + '\n', 'utf-8')
  } catch {
    // best-effort
  }
  return stored
}

/** Read the latest N AI recommendation records (newest → oldest). */
export async function listVoiceRecommendRecords(limit = 20): Promise<VoiceRecommendRecord[]> {
  const store = await loadRecommendStore()
  return store.entries.slice(0, Math.max(1, Math.min(50, Math.floor(limit))))
}

/** Delete one AI recommendation record (an unknown id succeeds idempotently). */
export async function removeVoiceRecommendRecord(id: string): Promise<void> {
  const store = await loadRecommendStore()
  const next = store.entries.filter(entry => entry.id !== id)
  if (next.length === store.entries.length) return
  const file = recommendStorePath()
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, JSON.stringify({ ...store, entries: next, updatedAt: new Date().toISOString() }, null, 2) + '\n', 'utf-8')
}

/** One recommendation: the candidate entry fields plus the reason given by the LLM. */
export type VoiceRecommendation = VendorVoiceEntry & { reason: string }

/** Host dependencies (the same seams as prompt-enhance):
 *  settings reads agent-default-model; llm is the lazily fetched host LLM accessor. */
export interface VoiceRecommendDeps {
  settings: { describe(options?: { redactSecrets?: boolean }): Array<{ ns: unknown; value?: unknown }> }
  llm?: () => unknown
}

/** Candidate cap written into the LLM prompt (the excess is noted in the prompt, asking the user to narrow the candidate set first). */
export const MAX_CANDIDATES_IN_PROMPT = 80
/** Truncation length for candidate descriptions (longer ones end with …). */
const MAX_DESCRIPTION_CHARS = 400
/** LLM call timeout. */
const RECOMMEND_TIMEOUT_MS = 45_000
/** Output token budget: most default models are reasoning models and thinking tokens count toward output, so leave headroom. */
const RECOMMEND_MAX_TOKENS = 8192

/** Requirement description + candidate pool → top-k recommendations (each with the LLM reason). */
export async function recommendVoices(
  deps: VoiceRecommendDeps,
  requirement: string,
  candidates: VendorVoiceEntry[],
  topK: number,
): Promise<VoiceRecommendation[]> {
  const text = requirement.trim()
  if (text === '') {
    throw new AudioGenError('The requirement description is empty; cannot recommend voices', 'recommend-empty-requirement')
  }
  if (candidates.length === 0) {
    throw new AudioGenError('The candidate voice pool is empty: check that the channel has a voice library configured, or relax the filters', 'recommend-no-candidates')
  }

  const descriptor = (deps.settings.describe({ redactSecrets: true }) ?? [])
    .find(candidate => String(candidate.ns) === 'agent-default-model')
  const value = (descriptor?.value ?? {}) as { provider?: unknown; model?: unknown }
  const provider = typeof value.provider === 'string' && value.provider.trim() !== '' ? value.provider.trim() : ''
  const model = typeof value.model === 'string' && value.model.trim() !== '' ? value.model.trim() : ''
  if (provider === '' || model === '') {
    throw new AudioGenError('No agent default model found (agent-default-model): configure a default model in Settings → Models first', 'no-default-model')
  }

  const runtime = deps.llm?.() as { stream?: (options: unknown) => AsyncIterable<unknown> } | undefined
  if (runtime === undefined || runtime.stream === undefined) {
    throw new AudioGenError('The host LLM service is unavailable (ctx.llm is not registered)', 'llm-unavailable')
  }

  const messages = buildRecommendMessages(text, candidates, topK)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new DOMException('The operation timed out.', 'TimeoutError')), RECOMMEND_TIMEOUT_MS)
  timer.unref?.()
  let output = ''
  let terminalFailure = ''
  try {
    for await (const chunk of runtime.stream({
      provider,
      model,
      // dsh-llm Message.content is a ContentBlock[] (e.g. [{ type: 'text', text }]), not a plain string.
      messages: [{ role: 'user', content: [{ type: 'text', text: messages.user }] }],
      system: messages.system,
      temperature: 0.2,
      maxTokens: RECOMMEND_MAX_TOKENS,
      signal: controller.signal,
    })) {
      const record = chunk as { type?: string; text?: string; block?: { type?: string; text?: string }; reason?: { kind?: string; failure?: { message?: string; code?: string } } }
      if (record.type === 'text-delta' && typeof record.text === 'string') {
        output += record.text
      } else if (record.type === 'block-end' && record.block !== undefined
        && record.block.type === 'text' && typeof record.block.text === 'string') {
        output += record.block.text
      } else if (record.type === 'finish' && record.reason !== undefined
        && record.reason.kind !== 'stop' && record.reason.kind !== undefined && terminalFailure === '') {
        const failure = record.reason.failure
        terminalFailure = typeof failure?.message === 'string' && failure.message.trim() !== ''
          ? `${failure.message}${typeof failure.code === 'string' ? ` (${failure.code})` : ''}`
          : `stream ${record.reason.kind}`
      }
    }
  } finally {
    clearTimeout(timer)
  }

  const content = stripFences(output.trim())
  if (content === '') {
    if (terminalFailure !== '') {
      throw new AudioGenError(`Voice recommendation failed: the LLM call errored (${terminalFailure}). Check that the default model in Settings → Models is usable`, 'recommend-llm-error')
    }
    throw new AudioGenError('The model returned no recommendations: check that the default model in Settings → Models is usable (or retry later)', 'recommend-empty-result')
  }

  const recommendations = parseVoiceRecommendations(content, candidates, topK)
  if (recommendations.length === 0) {
    throw new AudioGenError('The model recommendations did not match the candidate pool: retry, or narrow the candidates with language/keyword filters first', 'recommend-parse-failed')
  }
  return recommendations
}

/** Pure function: parse the LLM response and validate recommendations as pool members; invalid/invented ids are dropped.
 *
 * Accepts three response shapes (models do not always follow JSON):
 *  1. JSON {"recommendations": [{"voice_id"|"voice_name": "...", "reason": "..."}]}
 *  2. A JSON array [{"voice_id": "..."}, ...] or a single object {"voice_id": "..."}
 *  3. Plain text: split by line/comma/whitespace, then exact-match in the candidate pool (id or name, case-insensitive)
 */
export function parseVoiceRecommendations(
  content: string,
  candidates: VendorVoiceEntry[],
  topK: number,
): VoiceRecommendation[] {
  const limit = Math.max(1, Math.floor(Number.isFinite(topK) ? topK : 5))
  const results: VoiceRecommendation[] = []
  const seen = new Set<string>()

  const findCandidate = (raw: string): VendorVoiceEntry | undefined => {
    const needle = String(raw).trim()
    if (needle === '') return undefined
    const byId = candidates.find(candidate => candidate.voice_id === needle)
    if (byId !== undefined) return byId
    const byName = candidates.find(candidate => candidate.name.toLowerCase() === needle.toLowerCase())
    if (byName !== undefined) return byName
    // Lenient: candidate ids may differ in case, or names may differ in spacing
    const normalized = needle.toLowerCase().replace(/\s+/g, ' ')
    return candidates.find(candidate =>
      candidate.voice_id.toLowerCase() === normalized
      || candidate.name.toLowerCase().replace(/\s+/g, ' ') === normalized)
  }

  const push = (candidate: VendorVoiceEntry | undefined, reason: string): void => {
    if (candidate === undefined || results.length >= limit) return
    if (seen.has(candidate.voice_id)) return
    seen.add(candidate.voice_id)
    results.push({ ...candidate, reason })
  }

  const data = loadJsonLoose(content)
  const rawItems = data === null ? undefined
    : Array.isArray(data) ? data
      : typeof data === 'object' ? (data as Record<string, unknown>).recommendations
        : undefined

  if (Array.isArray(rawItems)) {
    for (const item of rawItems) {
      if (results.length >= limit) break
      if (typeof item !== 'object' || item === null || Array.isArray(item)) continue
      const record = item as Record<string, unknown>
      const raw = record.voice_id ?? record.voice_name ?? record.name ?? record.id
      const reason = typeof record.reason === 'string' ? record.reason.trim() : ''
      push(findCandidate(String(raw)), reason)
    }
  }

  // Plain-text fallback / when JSON did not yield enough recommendations: prefer substring matches (in order of appearance),
  // then exact token matches; both are validated against the candidate pool.
  if (results.length < limit) {
    const flat = content.replace(/```[a-zA-Z]*/g, ' ')
    const lower = flat.toLowerCase()
    // 1) A candidate id/name appears whole in the output (long names are not split by tokenization)
    const found = candidates
      .filter(candidate => {
        if (candidate.voice_id.length >= 3 && lower.includes(candidate.voice_id.toLowerCase())) return true
        if (candidate.name.length >= 3 && lower.includes(candidate.name.toLowerCase())) return true
        return false
      })
      .sort((a, b) => {
        const ai = lower.indexOf(a.voice_id.toLowerCase())
        const aiAlt = lower.indexOf(a.name.toLowerCase())
        const bi = lower.indexOf(b.voice_id.toLowerCase())
        const biAlt = lower.indexOf(b.name.toLowerCase())
        const posA = ai === -1 ? aiAlt : ai === -1 ? ai : ai
        const posB = bi === -1 ? biAlt : bi === -1 ? bi : bi
        return (posA === -1 ? Number.MAX_SAFE_INTEGER : posA) - (posB === -1 ? Number.MAX_SAFE_INTEGER : posB)
      })
    for (const candidate of found) {
      if (results.length >= limit) break
      push(candidate, '')
    }
    // 2) Exact token match (fallback when an English name is split into words)
    if (results.length < limit) {
      const tokens = flat
        .replace(/[{}[\],:;"'`\n\uFF0C\u3002\uFF01\uFF1F\u3001\uFF1B\uFF1A\uFF08\uFF09()\u3010\u3011\u300A\u300B]+/g, ' ')
        .split(/\s+/)
        .map(token => token.trim())
        .filter(token => token !== '')
      for (const token of tokens) {
        if (results.length >= limit) break
        push(findCandidate(token), '')
      }
    }
  }
  return results
}

/** Build the recommendation prompt: system (casting expert) + user (requirement + compact candidate JSON). */
export function buildRecommendMessages(
  requirement: string,
  candidates: VendorVoiceEntry[],
  topK: number,
): { system: string; user: string } {
  // Stable-first: put candidates with semantic hints (language/gender/age/accent/description) in front so the model
  // sees judgeable information within the first 80, rather than a pile of undescribed custom voices.
  const semantic = (entry: VendorVoiceEntry): boolean =>
    (entry.language !== undefined && entry.language !== '')
    || (entry.gender !== undefined && entry.gender !== '')
    || (entry.age !== undefined && entry.age !== '')
    || (entry.accent !== undefined && entry.accent !== '')
    || (entry.description !== undefined && entry.description !== '')
  const ordered = [...candidates].sort((a, b) => (semantic(a) === semantic(b) ? 0 : semantic(a) ? -1 : 1))
  const shown = ordered.slice(0, MAX_CANDIDATES_IN_PROMPT)
  const note = candidates.length > shown.length
    ? ` (note: ${candidates.length} candidates in total, only the first ${shown.length} are shown; the rest are not displayed, so pick only from the shown list or narrow the candidate set with filters first.)`
    : ''
  const system = [
    'You are a senior dubbing/casting expert. From the candidate voice list, pick the voices that best match the requirement described by the user.',
    'Requirements:',
    '1. Pick only from the candidate list; voice_id must exactly match a candidate and must never be invented. If candidates only carry voice names without semantic fields, judge from language/gender/age hints in the name (e.g. Male_Young_ or Chinese (Mandarin)_ prefixes).',
    '2. Weigh language, gender, perceived age and timbre character against the requirement, and the dubbing use case (narration/character/ad/game, etc.).',
    `3. Output only one JSON object: {"recommendations": [{"voice_id": "exact voice_id from the candidates", "reason": "short reason"}]}, at most ${Math.max(1, Math.floor(topK))} entries, ordered by recommendation priority; a candidate voice_id and voice_name may be identical or different — always use the voice_id field.`,
    '4. For the same requirement avoid recommending several clearly homogeneous voices; output nothing besides the JSON.',
  ].join('\n')
  const compact = shown.map(entry => ({
    voice_id: entry.voice_id,
    voice_name: entry.name,
    provider: entry.provider,
    source: entry.source,
    language: entry.language ?? null,
    locale: entry.locale ?? null,
    accent: entry.accent ?? null,
    gender: entry.gender ?? null,
    age: entry.age ?? null,
    category: entry.category ?? null,
    use_case: entry.use_case ?? null,
    // Official detail labels: ElevenLabs descriptive (serious/calm/whispery…) and the full labels key-values
    descriptive: entry.descriptive ?? null,
    labels: entry.labels ?? null,
    description: truncate(entry.description, MAX_DESCRIPTION_CHARS),
    has_preview: entry.preview_url !== undefined && entry.preview_url !== '',
  }))
  const user = `Requirement: ${requirement}\n\nCandidate voices (${shown.length} total):\n${JSON.stringify(compact, null, 1)}\n${note}`
  return { system, user }
}

function truncate(value: string | undefined, limit: number): string | null {
  if (value === undefined) return null
  return value.length <= limit ? value : `${value.slice(0, limit - 1)}…`
}

/** Strip any ``` code fences the model may have wrapped around the text. */
export function stripFences(value: string): string {
  if (value === '') return value
  const withoutFence = value.replace(/^```[a-zA-Z]*\s*\n?/, '').replace(/\n?```\s*$/, '')
  return withoutFence.trim()
}

/** Lenient JSON parsing: when parsing the whole text fails, try extracting from the first { to the last }. */
function loadJsonLoose(content: string): unknown {
  const text = stripFences(content)
  try {
    return JSON.parse(text)
  } catch {
    const start = text.indexOf('{')
    const end = text.lastIndexOf('}')
    if (start === -1 || end <= start) return null
    try {
      return JSON.parse(text.slice(start, end + 1))
    } catch {
      return null
    }
  }
}
