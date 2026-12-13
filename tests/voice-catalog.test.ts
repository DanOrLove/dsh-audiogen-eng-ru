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
