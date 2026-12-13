import { describe, expect, it } from 'vitest'
import { mapFishVoices, voiceCatalogSource } from '../src/voice-catalog.ts'

describe('voiceCatalogSource', () => {
  it('recognises Fish and OpenRouter channels', () => {
    expect(voiceCatalogSource('https://api.fish.audio')).toBe('fish')
    expect(voiceCatalogSource('https://openrouter.ai/api/v1')).toBe('fish')
    expect(voiceCatalogSource('https://api.openai.com/v1')).toBeUndefined()
    expect(voiceCatalogSource('https://api.elevenlabs.io')).toBeUndefined()
  })
})

describe('mapFishVoices', () => {
  const payload = {
    items: [
      { _id: 'a1', title: 'Спокойный женский голос', languages: ['ru'], tags: ['female', 'calm'] },
      { _id: 'a2', title: 'Меллстрой', languages: ['ru'], tags: ['male'] },
      { _id: 'a3', title: '', languages: [], tags: [] },
      { _id: 'a1', title: 'duplicate', languages: ['ru'], tags: [] },
      { title: 'no id', tags: [] },
      null,
    ],
  }

  it('keeps id, title, languages and gender, dropping duplicates and junk', () => {
    const voices = mapFishVoices(payload)
    expect(voices.map(v => v.id)).toEqual(['a1', 'a2', 'a3'])
    expect(voices[0]).toEqual({ id: 'a1', title: 'Спокойный женский голос', languages: ['ru'], gender: 'female' })
    expect(voices[1]?.gender).toBe('male')
    expect(voices[2]?.title).toBe('a3')
  })

  it('tolerates a malformed payload', () => {
    expect(mapFishVoices(null)).toEqual([])
    expect(mapFishVoices({})).toEqual([])
    expect(mapFishVoices({ items: 'nope' })).toEqual([])
  })
})

describe('fetchFishVoices pagination', () => {
  it('walks pages of at most 100 and stops at the requested size', async () => {
    const { fetchFishVoices } = await import('../src/voice-catalog.ts')
    const seen: string[] = []
    const page = (start: number, count: number) => ({
      items: Array.from({ length: count }, (_, i) => ({
        _id: `v${start + i}`, title: `Voice ${start + i}`, languages: ['ru'], tags: ['female'],
      })),
    })
    const fake = (async (input: unknown) => {
      const url = String(input)
      seen.push(url)
      const size = Number(new URL(url).searchParams.get('page_size'))
      const offset = Number(new URL(url).searchParams.get('offset'))
      if (size > 100) return new Response(JSON.stringify({ status: 422 }), { status: 422 })
      return new Response(JSON.stringify(page(offset, Math.min(size, 100 - 0))), { status: 200 })
    }) as unknown as typeof fetch

    const voices = await fetchFishVoices({ language: 'ru', limit: 150 }, fake)
    expect(voices.length).toBe(150)
    expect(seen.every(url => Number(new URL(url).searchParams.get('page_size')) <= 100)).toBe(true)
    expect(seen.length).toBe(2)
  })

  it('returns an empty list when the provider refuses', async () => {
    const { fetchFishVoices } = await import('../src/voice-catalog.ts')
    const fake = (async () => new Response('{}', { status: 422 })) as unknown as typeof fetch
    expect(await fetchFishVoices({ limit: 10 }, fake)).toEqual([])
  })
})
