import { describe, expect, it, vi } from 'vitest'
import { generateAudio } from '../src/audio-engine.ts'
import type { AudioChannel } from '../src/audio-engine.ts'

/**
 * Voice selection is provider-specific: OpenAI requires a voice, while
 * providers such as Fish Audio (reached through OpenRouter) pick their own
 * speaker when the field is omitted. Forcing "alloy" on a custom channel
 * silently replaced the provider default with a different voice.
 */
function stubFetch(bodies: Array<Record<string, unknown>>): () => void {
  const original = globalThis.fetch
  globalThis.fetch = vi.fn(async (_input: unknown, init?: { body?: unknown }) => {
    bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>)
    return new Response(new Uint8Array([0x49, 0x44, 0x33, 0x04, 0x00, 0x00]), {
      status: 200,
      headers: { 'content-type': 'audio/mpeg' },
    })
  }) as unknown as typeof fetch
  return () => { globalThis.fetch = original }
}

function channel(preset: string): AudioChannel {
  return {
    id: 'ch', preset, name: 'ch', apiUrl: 'https://example.test/v1', apiKey: 'k',
    models: [{ alias: 'M', id: 'm' }],
  }
}

const base = { mode: 'tts' as const, model: 'M', prompt: 'hello' }

describe('voice default per preset', () => {
  it('omits voice for a custom channel so the provider default applies', async () => {
    const bodies: Array<Record<string, unknown>> = []
    const restore = stubFetch(bodies)
    try {
      await generateAudio(channel('custom'), base)
      await generateAudio(channel('custom'), { ...base, voice: '  ' })
    } finally { restore() }
    expect(bodies[0]).not.toHaveProperty('voice')
    expect(bodies[1]).not.toHaveProperty('voice')
  })

  it('forwards an explicit voice verbatim', async () => {
    const bodies: Array<Record<string, unknown>> = []
    const restore = stubFetch(bodies)
    try {
      await generateAudio(channel('custom'), { ...base, voice: ' 80f9a9c5  ' })
    } finally { restore() }
    expect(bodies[0]?.voice).toBe('80f9a9c5')
  })

  it('keeps the historical alloy default for the openai preset', async () => {
    const bodies: Array<Record<string, unknown>> = []
    const restore = stubFetch(bodies)
    try {
      await generateAudio(channel('openai'), base)
    } finally { restore() }
    expect(bodies[0]?.voice).toBe('alloy')
  })
})
