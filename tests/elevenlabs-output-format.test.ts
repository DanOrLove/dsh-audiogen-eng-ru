/**
 * elevenLabsOutputFormat unit tests: combine the three panel parameters (format/sample rate/bitrate) into
 * ElevenLabs output_format (codec_sample_rate_bitrate), covering default filling,
 * errors for invalid combinations, and generateAudio carrying output_format in the official SFX request body.
 * Run: pnpm test (vitest)
 */
import { test } from 'vitest'
import assert from 'node:assert/strict'
import {
  elevenLabsOutputFormat,
  generateAudio,
  AudioGenError,
  type AudioChannel,
} from '../src/audio-engine.ts'

const byFormat = (format: string, sampleRate?: number, bitrate?: number) =>
  ({ format, sampleRate, bitrate })
const none = { format: '', sampleRate: undefined, bitrate: undefined }

test('no parameters at all → output_format is not sent (undefined)', () => {
  assert.equal(elevenLabsOutputFormat(none), undefined)
  assert.equal(elevenLabsOutputFormat({}), undefined)
})

test('format mp3 only → defaults to 44100Hz/128kbps', () => {
  assert.equal(elevenLabsOutputFormat(byFormat('mp3')), 'mp3_44100_128')
})

test('mp3 + 22050 → the bitrate fills in with the only valid value for that sample rate, 32', () => {
  assert.equal(elevenLabsOutputFormat(byFormat('mp3', 22050)), 'mp3_22050_32')
  assert.equal(elevenLabsOutputFormat(byFormat('mp3', 24000)), 'mp3_24000_48')
})

test('mp3 + 44100 + 192 → mp3_44100_192 (Creator plan)', () => {
  assert.equal(elevenLabsOutputFormat(byFormat('mp3', 44100, 192)), 'mp3_44100_192')
})

test('pcm sample rates carry no bitrate', () => {
  assert.equal(elevenLabsOutputFormat(byFormat('pcm', 8000)), 'pcm_8000')
  assert.equal(elevenLabsOutputFormat(byFormat('pcm', 16000)), 'pcm_16000')
  assert.equal(elevenLabsOutputFormat(byFormat('pcm', 44100)), 'pcm_44100')
})

test('ulaw/alaw are 8000 only; opus is 48000/32 only', () => {
  assert.equal(elevenLabsOutputFormat(byFormat('ulaw')), 'ulaw_8000')
  assert.equal(elevenLabsOutputFormat(byFormat('alaw', 8000)), 'alaw_8000')
  assert.equal(elevenLabsOutputFormat(byFormat('opus')), 'opus_48000_32')
  assert.equal(elevenLabsOutputFormat(byFormat('opus', 48000, 32)), 'opus_48000_32')
})

test('sample rate/bitrate only defaults to the mp3 codec', () => {
  assert.equal(elevenLabsOutputFormat(byFormat('', 22050)), 'mp3_22050_32')
  assert.equal(elevenLabsOutputFormat(byFormat('', undefined, 192)), 'mp3_44100_192')
})

test('format is case-insensitive; blank input counts as missing', () => {
  assert.equal(elevenLabsOutputFormat(byFormat('MP3', 44100, 96)), 'mp3_44100_96')
  assert.equal(elevenLabsOutputFormat(byFormat('  ')), undefined)
})

test('invalid codec (wav/flac/ogg) → an actionable error', () => {
  assert.throws(() => elevenLabsOutputFormat(byFormat('wav')), (error: unknown) => {
    assert.ok(error instanceof AudioGenError)
    assert.equal(error.code, 'audio-bad-format')
    assert.match(error.message, /Unsupported ElevenLabs output format "wav"/)
    assert.match(error.message, /mp3\/pcm\/ulaw\/alaw\/opus/)
    return true
  })
})

test('invalid sample rate → errors and lists the valid values', () => {
  assert.throws(() => elevenLabsOutputFormat(byFormat('mp3', 48000)), /supports only 22050\/24000\/44100Hz/)
  assert.throws(() => elevenLabsOutputFormat(byFormat('pcm', 1000)), /supports only 8000\/16000\/22050\/24000\/32000\/44100\/48000Hz/)
})

test('invalid bitrate → errors; a bitrate with pcm reports that the codec carries no bitrate', () => {
  assert.throws(() => elevenLabsOutputFormat(byFormat('mp3', 22050, 64)), /supports only 32kbps/)
  assert.throws(() => elevenLabsOutputFormat(byFormat('opus', 48000, 64)), /supports only 32kbps/)
  assert.throws(() => elevenLabsOutputFormat(byFormat('pcm', 16000, 128)), /no bitrate/)
})

test('generateAudio carries the combined output_format in the official ElevenLabs SFX request body', async () => {
  const channel: AudioChannel = {
    id: 'eleven-1',
    preset: 'elevenlabs',
    name: 'ElevenLabs',
    apiUrl: 'https://api.elevenlabs.io/v1',
    apiKey: 'test-key',
    models: [],
  }
  const captured: Array<{ url: string; body: Record<string, unknown> }> = []
  ;(globalThis as { fetch: unknown }).fetch = async (url: string | URL, init?: RequestInit) => {
    captured.push({ url: String(url), body: JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown> })
    return new Response(new Uint8Array([0x49, 0x44, 0x33, 0x04, 0, 0, 0, 0, 0, 0]), {
      status: 200,
      headers: { 'content-type': 'audio/mpeg' },
    })
  }
  await generateAudio(channel, {
    mode: 'sfx',
    model: 'eleven_text_to_sound_v2',
    upstream: 'eleven_text_to_sound_v2',
    prompt: 'thunder rumble',
    format: 'mp3',
    sampleRate: 22050,
    bitrate: 32,
  })
  assert.equal(captured.length, 1)
  assert.ok(captured[0]!.url.includes('/sound-generation'))
  assert.equal(captured[0]!.body.output_format, 'mp3_22050_32')
  assert.equal(captured[0]!.body.model_id, 'eleven_text_to_sound_v2')
  assert.equal(captured[0]!.body.text, 'thunder rumble')
})

test('generateAudio does not send output_format when format/sample rate/bitrate are missing', async () => {
  const channel: AudioChannel = {
    id: 'eleven-1',
    preset: 'elevenlabs',
    name: 'ElevenLabs',
    apiUrl: 'https://api.elevenlabs.io/v1',
    apiKey: 'test-key',
    models: [],
  }
  const captured: Array<{ body: Record<string, unknown> }> = []
  ;(globalThis as { fetch: unknown }).fetch = async (url: string | URL, init?: RequestInit) => {
    captured.push({ body: JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown> })
    return new Response(new Uint8Array([0x49, 0x44, 0x33, 0x04, 0, 0, 0, 0, 0, 0]), {
      status: 200,
      headers: { 'content-type': 'audio/mpeg' },
    })
  }
  await generateAudio(channel, { mode: 'sfx', model: 'eleven_text_to_sound_v2', upstream: 'eleven_text_to_sound_v2', prompt: 'rain' })
  assert.equal(captured[0]!.body.output_format, undefined)
})

test('generateAudio throws an invalid combination straight to the caller (no silent parameter changes)', async () => {
  const channel: AudioChannel = {
    id: 'eleven-1',
    preset: 'elevenlabs',
    name: 'ElevenLabs',
    apiUrl: 'https://api.elevenlabs.io/v1',
    apiKey: 'test-key',
    models: [],
  }
  ;(globalThis as { fetch: unknown }).fetch = async () => {
    throw new Error('should not be reached')
  }
  await assert.rejects(
    generateAudio(channel, { mode: 'sfx', model: 'eleven_text_to_sound_v2', upstream: 'eleven_text_to_sound_v2', prompt: 'rain', format: 'wav' }),
    (error: unknown) => error instanceof AudioGenError && error.code === 'audio-bad-format',
  )
})
