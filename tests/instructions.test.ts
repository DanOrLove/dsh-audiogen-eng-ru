import { describe, expect, it, vi } from 'vitest'
import { generateAudio } from '../src/audio-engine.ts'
import type { AudioChannel } from '../src/audio-engine.ts'

/**
 * OpenRouter-style OpenAI-compatible endpoints accept a free-form `instructions`
 * field. It must be forwarded verbatim when the caller supplies it and left out
 * entirely otherwise (vendors that do not understand the field reject a stray
 * empty value).
 */
describe('OpenAI-compatible TTS instructions', () => {
  const channel: AudioChannel = {
    id: 'ch-test',
    preset: 'custom',
    name: 'Test channel',
    apiUrl: 'https://example.test/v1',
    apiKey: 'test-key',
    models: [{ alias: 'Test Model', id: 'fish-audio/s3-pro:free' }],
  }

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

  it('forwards instructions when provided and omits them otherwise', async () => {
    const bodies: Array<Record<string, unknown>> = []
    const restore = stubFetch(bodies)
    try {
      await generateAudio(channel, { mode: 'tts', model: 'Test Model', upstream: 'fish-audio/s3-pro:free', prompt: 'hello' })
      await generateAudio(channel, { mode: 'tts', model: 'Test Model', upstream: 'fish-audio/s3-pro:free', prompt: 'hello', instructions: 'лай, шёпот' })
      await generateAudio(channel, { mode: 'tts', model: 'Test Model', upstream: 'fish-audio/s3-pro:free', prompt: 'hello', instructions: '   ' })
    } finally {
      restore()
    }

    expect(bodies).toHaveLength(3)
    expect(bodies[0]?.instructions).toBeUndefined()
    expect(bodies[1]?.instructions).toBe('лай, шёпот')
    expect(bodies[2]?.instructions).toBeUndefined()
    // The base OpenAI-compatible shape stays untouched.
    expect(bodies[1]?.input).toBe('hello')
    expect(bodies[1]?.model).toBe('fish-audio/s3-pro:free')
  })
})
