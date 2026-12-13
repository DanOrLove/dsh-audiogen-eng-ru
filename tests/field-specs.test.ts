import { describe, expect, it } from 'vitest'
import { globalFieldSpecs } from '../src/client/field-specs.ts'

/** The TTS field list is assembled by hand, so a field can exist in the spec
 * table yet never render; these tests pin the visible control set per preset. */
function keysFor(presets: string[]): string[] {
  return globalFieldSpecs('tts', presets).map(spec => String(spec.key))
}

describe('TTS field list', () => {
  it('shows the instructions control for OpenAI-compatible presets', () => {
    expect(keysFor(['custom'])).toContain('instructions')
    expect(keysFor(['openai'])).toContain('instructions')
  })

  it('hides the instructions control for vendor presets that do not take it', () => {
    expect(keysFor(['minimax'])).not.toContain('instructions')
    expect(keysFor(['elevenlabs'])).not.toContain('instructions')
  })

  it('always shows the core TTS controls', () => {
    for (const preset of ['custom', 'openai', 'minimax', 'elevenlabs']) {
      const keys = keysFor([preset])
      expect(keys).toEqual(expect.arrayContaining(['voice', 'speed', 'format']))
    }
  })
})
