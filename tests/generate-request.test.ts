import { describe, expect, it } from 'vitest'
import { parseGenerateRequest } from '../src/routes.ts'

/**
 * The HTTP generate route whitelists body fields, so a field the panel sends is
 * dropped unless it appears here — the `instructions` regression was exactly
 * that: the field rendered and was posted, but the host discarded it.
 */
describe('parseGenerateRequest', () => {
  const base = { mode: 'tts', model: 'Fish Audio S3 Pro', prompt: 'hello', voice: 'alloy' }

  it('keeps the OpenAI-compatible instructions field', () => {
    const request = parseGenerateRequest({ ...base, instructions: '  смейся  ' })
    expect(request?.instructions).toBe('смейся')
  })

  it('drops an empty instructions field', () => {
    expect(parseGenerateRequest({ ...base, instructions: '   ' })?.instructions).toBeUndefined()
    expect(parseGenerateRequest(base)?.instructions).toBeUndefined()
  })

  it('rejects a request without a prompt', () => {
    expect(parseGenerateRequest({ ...base, prompt: '  ' })).toBeUndefined()
  })
})
