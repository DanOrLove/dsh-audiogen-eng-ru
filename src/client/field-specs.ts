/**
 * Vendor-aware field spec table: declares which parameters the panel shows per (channel preset × mode),
 * and which channels each parameter applies to. The engine is unchanged — it already consumes fields per channel;
 * this module only decides what is shown and each field's label/enum/validation per channel.
 */

import type { AudioMode } from '../protocol.ts'

/** The set of field keys matching the panel form state. */
export type FieldKey =
  | 'duration'
  | 'format'
  | 'lyrics'
  | 'instrumental'
  | 'sampleRate'
  | 'bitrate'
  | 'audioChannel'
  | 'voice'
  | 'instructions'
  | 'speed'
  | 'emotion'
  | 'vol'
  | 'pitch'
  | 'toneText'
  | 'subtitle'
  | 'loop'
  | 'promptInfluence'
  | 'seed'
  | 'steps'
  | 'cfgScale'

export interface FieldSpec {
  key: FieldKey
  label: string
  type: 'text' | 'number' | 'select' | 'checkbox'
  options?: string[]
  placeholder?: string
  min?: number
  max?: number
  step?: number
  /** Official field name/description (tooltip). */
  hint?: string
  /** Rendered inside the collapsible "Advanced parameters". */
  advanced?: boolean
  /** Applicable channel presets; undefined = universal. */
  presets?: string[]
}

const PRESET_MINIMAX = 'minimax'
const PRESET_ELEVENLABS = 'elevenlabs'
const PRESET_STABILITY = 'stability-audio'

/** Music output formats supported per preset (the intersection is used for global fields). */
const MUSIC_FORMATS: Record<string, string[]> = {
  [PRESET_MINIMAX]: ['mp3', 'wav', 'pcm'],
  [PRESET_ELEVENLABS]: ['mp3', 'wav'],
  [PRESET_STABILITY]: ['mp3', 'wav'],
}

const MUSIC_KEYS: FieldKey[] = ['duration', 'format', 'lyrics', 'instrumental', 'sampleRate', 'bitrate']
const TTS_KEYS: FieldKey[] = ['voice', 'instructions', 'speed', 'format', 'emotion', 'vol', 'pitch', 'toneText', 'sampleRate', 'bitrate', 'audioChannel', 'subtitle']
const SFX_KEYS: FieldKey[] = ['duration', 'format', 'sampleRate', 'bitrate', 'loop', 'promptInfluence', 'seed', 'steps', 'cfgScale']

export function presetSupports(preset: string, key: FieldKey, mode: AudioMode): boolean {
  const p = preset.toLowerCase()
  const K = MUSIC_KEYS.includes(key) ? MUSIC_KEYS : TTS_KEYS.includes(key) ? TTS_KEYS : SFX_KEYS
  if (!K.includes(key)) return true
  switch (key) {
    case 'lyrics':
    case 'instrumental':
      return p === PRESET_MINIMAX || p === PRESET_ELEVENLABS
    case 'sampleRate':
    case 'bitrate':
      // MiniMax: separate sample-rate/bitrate fields (audio_setting); ElevenLabs SFX only: combined with format into output_format.
      return p === PRESET_MINIMAX || (mode === 'sfx' && p === PRESET_ELEVENLABS)
    case 'audioChannel':
      return p === PRESET_MINIMAX
    case 'instructions':
      // OpenRouter-style OpenAI-compatible endpoints only (custom and openai presets).
      return p === 'custom' || p === 'openai' || p === ''
    case 'emotion':
    case 'vol':
    case 'pitch':
    case 'toneText':
    case 'subtitle':
      return p === PRESET_MINIMAX
    case 'loop':
    case 'promptInfluence':
      return p === PRESET_ELEVENLABS
    case 'seed':
    case 'steps':
    case 'cfgScale':
      return p === PRESET_STABILITY
    default:
      return true
  }
}

const SPECS: Record<FieldKey, Omit<FieldSpec, 'key' | 'presets'>> = {
  duration: { label: 'Duration (s)', type: 'number', min: 1, max: 200, placeholder: '30', hint: 'duration; MiniMax music ≤190, ElevenLabs music 3-600 (converted to ms), Stability 190/380 depending on the model' },
  format: { label: 'Output format', type: 'select', options: ['mp3', 'wav', 'pcm', 'flac', 'ogg'], hint: 'format / output_format / response_format' },
  lyrics: { label: 'Lyrics (empty in instrumental mode; separate stanzas with blank lines)', type: 'text', placeholder: 'First stanza…\n\nSecond stanza…', hint: 'MiniMax lyrics / ElevenLabs lyrics_text' },
  instrumental: { label: 'Instrumental (no lyrics/vocals)', type: 'checkbox', hint: 'MiniMax is_instrumental / ElevenLabs force_instrumental' },
  sampleRate: { label: 'Sample rate', type: 'select', options: ['16000', '24000', '32000', '44100'], placeholder: 'Default (44100)', hint: 'audio_setting.sample_rate: 16000-44100' },
  bitrate: { label: 'Bitrate bps', type: 'select', options: ['32000', '64000', '128000', '256000'], placeholder: 'Default (256000)', hint: 'audio_setting.bitrate: 32000-256000' },
  audioChannel: { label: 'Channels', type: 'select', options: ['1', '2'], placeholder: 'Default (1)', hint: 'audio_setting.channel (TTS)' },
  voice: { label: 'Voice', type: 'text', placeholder: 'Custom voice', hint: 'voice_id (required for MiniMax) / voice (ElevenLabs) / provider-specific voice id for custom channels — leave empty to use the provider default (Fish Audio: any of its voice reference ids)' },
  instructions: { label: 'Instructions (style / emotion)', type: 'text', placeholder: 'e.g. laugh, whisper, speak slowly', hint: 'instructions: extra style/emotion hints for OpenAI-compatible endpoints (OpenRouter supports it)' },
  speed: { label: 'Speed', type: 'number', min: 0.5, max: 2, step: 0.1, placeholder: '1.0', hint: 'speed (MiniMax 0.5-2)' },
  emotion: { label: 'Emotion', type: 'text', placeholder: 'happy / sad / angry / nervous…', hint: 'voice_setting.emotion', advanced: true },
  vol: { label: 'Volume (0-10)', type: 'number', min: 0, max: 10, step: 0.5, placeholder: '1', hint: 'voice_setting.vol', advanced: true },
  pitch: { label: 'Pitch (-12~12)', type: 'number', min: -12, max: 12, placeholder: '0', hint: 'voice_setting.pitch', advanced: true },
  toneText: { label: 'Pronunciation dictionary (one per line: "word/pronunciation")', type: 'text', placeholder: 'word/(chu3)(li3)\nstory/dangerous', hint: 'pronunciation_dict.tone', advanced: true },
  subtitle: { label: 'Generate subtitles (subtitle_enable)', type: 'checkbox', hint: 'subtitle_enable', advanced: true },
  loop: { label: 'Loop sound effect (seamless loop)', type: 'checkbox', hint: 'ElevenLabs loop (eleven_text_to_sound_v2 only)' },
  promptInfluence: { label: 'Prompt influence (0-1)', type: 'number', min: 0, max: 1, step: 0.1, placeholder: '0.3', hint: 'prompt_influence: higher follows the prompt more closely' },
  seed: { label: 'seed', type: 'number', min: 0, max: 4294967294, placeholder: 'Default (random)', hint: 'Stable Audio seed (same params reproduce the audio)' },
  steps: { label: 'steps', type: 'number', min: 4, max: 100, placeholder: 'Default', hint: 'Stable Audio sampling steps (2: 30-100; 2.5/3: 4-8)' },
  cfgScale: { label: 'cfg_scale', type: 'number', min: 1, max: 25, placeholder: 'Default', hint: 'Stable Audio prompt adherence (2 default 7, 2.5/3 default 1)' },
}

function specOf(key: FieldKey, presets?: string[]): FieldSpec {
  return { key, ...SPECS[key], ...(presets === undefined ? {} : { presets }) }
}

/** Sound-effect output codecs per preset (ElevenLabs = output_format codec; Stability = mp3/wav). */
const SFX_FORMATS: Record<string, string[]> = {
  [PRESET_ELEVENLABS]: ['mp3', 'pcm', 'ulaw', 'alaw', 'opus'],
  [PRESET_STABILITY]: ['mp3', 'wav'],
}

/** ElevenLabs SFX output_format sample rates (Hz) and bitrates (kbps) enums. */
const ELEVENLABS_SFX_SAMPLE_RATES: string[] = ['8000', '16000', '22050', '24000', '32000', '44100', '48000']
const ELEVENLABS_SFX_BITRATES: string[] = ['32', '48', '64', '96', '128', '192']

/** Options for a field by (field × channel preset × mode); unknown combinations return undefined (callers fall back to the global options).
 *  Global fields and the per-model override matrix share the same enums so the two never diverge. */
export function fieldOptionsFor(key: FieldKey, preset: string, mode?: AudioMode): string[] | undefined {
  const p = preset.toLowerCase()
  if (key === 'format') {
    if (mode === 'sfx') return SFX_FORMATS[p] ?? ['mp3', 'wav', 'pcm']
    if (mode === 'music') return MUSIC_FORMATS[p] ?? ['mp3', 'wav', 'pcm']
    return undefined
  }
  if (key === 'sampleRate') {
    return p === PRESET_ELEVENLABS ? ELEVENLABS_SFX_SAMPLE_RATES : p === PRESET_MINIMAX ? SPECS.sampleRate.options : undefined
  }
  if (key === 'bitrate') {
    return p === PRESET_ELEVENLABS ? ELEVENLABS_SFX_BITRATES : p === PRESET_MINIMAX ? SPECS.bitrate.options : undefined
  }
  return undefined
}

/** The "global field" list for the current mode + selected model set (channel set). */
export function globalFieldSpecs(mode: AudioMode | 'voice_recommend', presets: string[]): FieldSpec[] {
  if (mode === 'voice_recommend') return []
  const list: FieldSpec[] = []
  const all = (key: FieldKey, keys: FieldKey[]): boolean => keys.includes(key) && presets.every(preset => presetSupports(preset, key, mode))
  if (mode === 'tts') {
    list.push(specOf('voice'), specOf('speed'))
    // OpenRouter-style endpoints take extra style/emotion hints; only the
    // presets that actually forward the field get the control.
    if (all('instructions', TTS_KEYS)) list.push(specOf('instructions'))
    list.push({ ...specOf('format'), options: ['mp3', 'wav', 'flac', 'ogg', 'pcm'] })
    const advanced = (['emotion', 'vol', 'pitch', 'toneText', 'sampleRate', 'bitrate', 'audioChannel', 'subtitle'] as FieldKey[]).filter(key => all(key, TTS_KEYS) && presets.length > 0)
    for (const key of advanced) list.push(specOf(key))
  } else if (mode === 'music') {
    list.push(specOf('duration'))
    // Format options are the intersection of what the selected channels support (fall back to mp3/wav when empty)
    const supported: string[][] = presets.length === 0 ? [['mp3', 'wav', 'pcm']] : presets.map(preset => MUSIC_FORMATS[preset.toLowerCase()] ?? ['mp3', 'wav'])
    const intersect: string[] = supported.reduce<string[]>((acc, cur) => acc.filter(item => cur.includes(item)), supported[0] ?? ['mp3', 'wav'])
    list.push({ ...specOf('format'), options: intersect.length > 0 ? intersect : ['mp3', 'wav'] })
    if (all('lyrics', MUSIC_KEYS) && presets.length > 0) list.push(specOf('lyrics'))
    if (all('instrumental', MUSIC_KEYS) && presets.length > 0) list.push(specOf('instrumental'))
    if (all('sampleRate', MUSIC_KEYS) && presets.length > 0) list.push(specOf('sampleRate'))
    if (all('bitrate', MUSIC_KEYS) && presets.length > 0) list.push(specOf('bitrate'))
  } else if (mode === 'sfx') {
    list.push(specOf('duration'))
    // Format options are the intersection of what the selected channels support (fall back to mp3 when empty)
    const supported: string[][] = presets.length === 0 ? [['mp3', 'wav', 'pcm']] : presets.map(preset => SFX_FORMATS[preset.toLowerCase()] ?? ['mp3', 'wav'])
    const intersect: string[] = supported.reduce<string[]>((acc, cur) => acc.filter(item => cur.includes(item)), supported[0] ?? ['mp3'])
    list.push({ ...specOf('format'), options: intersect.length > 0 ? intersect : ['mp3'] })
    if (all('loop', SFX_KEYS) && presets.length > 0) list.push(specOf('loop'))
    if (all('promptInfluence', SFX_KEYS) && presets.length > 0) list.push(specOf('promptInfluence'))
    // ElevenLabs SFX: sample rate/bitrate are combined with format into output_format (codec_sample_rate_bitrate); the engine does the combining.
    if (all('sampleRate', SFX_KEYS) && presets.length > 0) {
      list.push({
        ...specOf('sampleRate'),
        options: presets.flatMap(preset => fieldOptionsFor('sampleRate', preset, mode) ?? []),
        placeholder: 'Default (44100)',
        hint: 'ElevenLabs SFX sample rate (Hz): combined with format/bitrate into output_format (e.g. mp3_22050_32); pcm/ulaw/alaw carry no bitrate',
      })
    }
    if (all('bitrate', SFX_KEYS) && presets.length > 0) {
      list.push({
        ...specOf('bitrate'),
        label: 'Bitrate (kbps)',
        options: presets.flatMap(preset => fieldOptionsFor('bitrate', preset, mode) ?? []),
        placeholder: 'Default (128)',
        hint: 'ElevenLabs SFX bitrate (kbps, not bps): combined with format/sample rate into output_format; 192 needs a Creator plan or above',
      })
    }
    if (all('seed', SFX_KEYS) && presets.length > 0) list.push(specOf('seed'), specOf('steps'), specOf('cfgScale'))
  }
  return list
}

/** Full field set of the "per-model parameter override" matrix (including applicable-channel tags). */
export function overrideRowSpecs(mode: AudioMode | 'voice_recommend'): Array<FieldSpec & { presets: string[] }> {
  if (mode === 'voice_recommend') return []
  const rows: Array<FieldSpec & { presets: string[] }> = []
  const presets: Array<[FieldKey, string[]]> = [
    ['format', [PRESET_MINIMAX, PRESET_ELEVENLABS, PRESET_STABILITY]],
    ['duration', [PRESET_MINIMAX, PRESET_ELEVENLABS, PRESET_STABILITY]],
    ['voice', [PRESET_MINIMAX, PRESET_ELEVENLABS]],
    ['speed', [PRESET_MINIMAX, PRESET_ELEVENLABS]],
    ['lyrics', [PRESET_MINIMAX, PRESET_ELEVENLABS]],
    ['instrumental', [PRESET_MINIMAX, PRESET_ELEVENLABS]],
    // Sample rate/bitrate: separate MiniMax fields (all modes); for ElevenLabs SFX they combine with format into output_format.
    ['sampleRate', mode === 'sfx' ? [PRESET_ELEVENLABS] : [PRESET_MINIMAX]],
    ['bitrate', mode === 'sfx' ? [PRESET_ELEVENLABS] : [PRESET_MINIMAX]],
    ['audioChannel', [PRESET_MINIMAX]],
    ['emotion', [PRESET_MINIMAX]],
    ['vol', [PRESET_MINIMAX]],
    ['pitch', [PRESET_MINIMAX]],
    ['toneText', [PRESET_MINIMAX]],
    ['subtitle', [PRESET_MINIMAX]],
    ['loop', [PRESET_ELEVENLABS]],
    ['promptInfluence', [PRESET_ELEVENLABS]],
    ['seed', [PRESET_STABILITY]],
    ['steps', [PRESET_STABILITY]],
    ['cfgScale', [PRESET_STABILITY]],
  ]
  for (const [key, applicable] of presets) {
    const spec = specOf(key, applicable)
    rows.push({ ...spec, presets: applicable })
  }
  return rows
}

/** Display name of a channel preset. */
export function presetLabel(preset: string): string {
  if (preset === PRESET_MINIMAX) return 'MiniMax'
  if (preset === PRESET_ELEVENLABS) return 'ElevenLabs'
  if (preset === PRESET_STABILITY) return 'Stability'
  if (preset === 'openai-tts') return 'OpenAI'
  return 'Custom'
}
