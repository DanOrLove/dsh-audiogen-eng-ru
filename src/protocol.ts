/**
 * Wire contract shared by the host and client halves of dsh-audiogen:
 * settings namespace, route paths, generate payload/result shapes.
 * Pure types and constants — safe for the client bundle to inline.
 */

/** Settings namespace this plugin owns (host settings seam + bridge). */
export const AUDIOGEN_SETTINGS_NAMESPACE = 'dsh-audiogen'

/** Published package version shared by the host updater and the client UI. */
export const PLUGIN_VERSION = '0.4.24'

/** Same-origin route family (loopback-only, mirroring dsh-imagegen). */
export const SETTINGS_API = {
  describe: '/api/dsh-audiogen/settings/describe',
  mutate: '/api/dsh-audiogen/settings/mutate',
} as const

/** The audio-generation proxy route. */
export const GENERATE_API = '/api/dsh-audiogen/generate' as const

/** Loopback-only task cancellation route (aborts the host-side upstream call). */
export const TASK_API = {
  cancel: '/api/dsh-audiogen/task/cancel',
} as const

/** Loopback-only prompt enhancement route (uses the agent's default model). */
export const ENHANCE_API = '/api/dsh-audiogen/prompt/enhance' as const

/** Host-mediated built-in provider catalog (channels the user can instantiate). */
export const PRESETS_API = '/api/dsh-audiogen/presets' as const

/** LLM model catalog: candidates for the prompt-enhance model (from the Settings → Models providers). */
export const LLM_MODELS_API = '/api/dsh-audiogen/llm/models' as const

/** Host-mediated model/voice discovery endpoint. */
export const MODEL_API = {
  discover: '/api/dsh-audiogen/models/discover',
} as const

/** Vendor voice management (browse/filter + delete) endpoints. */
/** One entry of a provider's public voice catalog. */
export interface CatalogVoice {
  id: string
  title: string
  languages: string[]
  /** 'male' | 'female' when the provider tags it, otherwise an empty string. */
  gender: string
}

export const VOICES_API = {
  list: '/api/dsh-audiogen/voices/list',
  /** Provider voice catalog (Fish Audio's public list) for the panel's picker. */
  catalog: '/api/dsh-audiogen/voices/catalog',
  delete: '/api/dsh-audiogen/voices/delete',
  recommend: '/api/dsh-audiogen/voices/recommend',
  recommendHistory: {
    list: '/api/dsh-audiogen/voices/recommend-history/list',
    remove: '/api/dsh-audiogen/voices/recommend-history/remove',
  },
} as const

/** A recorded AI voice-recommendation result (the panel and the agent share the same storage). */
export interface VoiceRecommendRecord {
  id: string
  createdAt: number
  /** Channel display name (e.g. MiniMax / ElevenLabs). */
  channel: string
  /** Channel id (used by "Generate with this voice" to switch the target channel). */
  channel_id?: string
  vendor: string
  requirement: string
  /** Candidate pool size (at recommendation time). */
  candidate_count: number
  top_k: number
  /** Filters used for the recommendation (language/keyword/use_case/accent… snapshot). */
  filters?: Record<string, string | boolean>
  recommendations: Array<{
    voice_id: string
    name: string
    source: string
    deletable: boolean
    language?: string
    locale?: string
    accent?: string
    gender?: string
    age?: string
    use_case?: string
    category?: string
    /** Full labels returned by the vendor (ElevenLabs shared-voices labels kept verbatim). */
    labels?: Record<string, string>
    /** ElevenLabs descriptive labels (e.g. serious / calm / whispery), used for casting ranking. */
    descriptive?: string
    description?: string
    preview_url?: string
    reason: string
  }>
}

/** One normalized vendor voice entry (see voice-manager). */
export interface VoiceEntry {
  provider: string
  voice_id: string
  name: string
  /** system | custom | owned | shared | configured — determines deletability. */
  source: 'system' | 'custom' | 'owned' | 'shared' | 'configured'
  deletable: boolean
  language?: string
  locale?: string
  accent?: string
  gender?: string
  age?: string
  use_case?: string
  category?: string
  /** Full labels returned by the vendor (ElevenLabs labels kept verbatim). */
  labels?: Record<string, string>
  /** ElevenLabs descriptive labels (e.g. serious / calm / whispery). */
  descriptive?: string
  description?: string
  preview_url?: string
}

/** Browsing request for the panel/agent voice list. */
export interface VoicesListRequest {
  /** Channel name or id; defaults to the default channel. */
  channel?: string
  language?: string
  keyword?: string
  source?: string
  /** Max returned entries (default 100, hard cap 500). */
  limit?: number
  /** Official /v1/shared-voices server-side filters (ElevenLabs only). */
  search?: string
  use_case?: string
  accent?: string
  gender?: string
  age?: string
  locale?: string
  category?: string
  sort?: string
  featured?: boolean
  free_users_allowed?: boolean
  descriptive?: boolean
}

/** Delete request (irreversible; confirm must be true). */
export interface VoicesDeleteRequest {
  channel?: string
  voice_id: string
  confirm: boolean
}

/** Prompt-based recommendation request: a requirement description plus optional candidate-pool narrowing filters. */
export interface VoicesRecommendRequest extends VoicesListRequest {
  /** Natural-language requirement (e.g. "clear, sweet 17-year-old female voice for a lively heroine"). */
  requirement: string
  /** Number of recommendations (1-10, default 5). */
  top_k?: number
}

/** One recommendation: a voice entry plus the LLM's reason (reuses the VoiceEntry shape so the frontend can render/reuse it directly). */
export interface VoiceRecommendation extends VoiceEntry {
  reason: string
}

/** Loopback-only audio file reader for panel/tool-result previews. */
export const AUDIO_API = {
  file: '/api/dsh-audiogen/audio',
} as const

/** Host-persisted generation history routes. */
export const HISTORY_API = {
  list: '/api/dsh-audiogen/history/list',
  append: '/api/dsh-audiogen/history/append',
  remove: '/api/dsh-audiogen/history/remove',
  clear: '/api/dsh-audiogen/history/clear',
  audio: '/api/dsh-audiogen/history/audio',
} as const

/** Host-persisted resource-library routes. */
export const LIBRARY_API = {
  list: '/api/dsh-audiogen/library/list',
  save: '/api/dsh-audiogen/library/save',
  update: '/api/dsh-audiogen/library/update',
  remove: '/api/dsh-audiogen/library/remove',
  audio: '/api/dsh-audiogen/library/audio',
} as const

/** Maximum number of history entries retained host-side (oldest evicted). */
export const HISTORY_MAX = 50

/** Audio generation modes. */
export type AudioMode = 'tts' | 'music' | 'sfx' | 'voice_design'

/** Resource-library entry kinds (map to directories under library/). */
export type LibraryType = 'voice' | 'music' | 'sfx' | 'tts'

/** Voice resources: gender bucket (male / female / custom). */
export type VoiceCategory = 'male' | 'female' | 'custom'

/** All library types, for iteration and validation. */
export const LIBRARY_TYPES: readonly LibraryType[] = ['voice', 'music', 'sfx', 'tts'] as const

/** The capability category of an audio model/voice. */
export type AudioModelCategory =
  | 'tts'
  | 'music'
  | 'sfx'
  | 'voice_design'
  | 'voice_clone'

/** One model mapping in a channel's catalog: display alias → upstream id. */
export interface ModelMapping {
  /** User-facing model/voice name (defaults to the upstream id). */
  alias: string
  /** Upstream model or voice id sent to the provider. */
  id: string
  /** Optional capability category, used by the UI to group model lists. */
  category?: AudioModelCategory
}

/** An LLM candidate model from Settings → Models (for the prompt-enhance model dropdown). */
export interface LlmModelOption {
  /** Provider route (e.g. deepseek-official / google). */
  provider: string
  /** Provider display name (e.g. DeepSeek / google). */
  providerName: string
  /** Model id (upstream model, e.g. deepseek-v4-flash-vision-exp). */
  id: string
  /** Model display name. */
  name: string
}

/** A model/voice discovered from a vendor endpoint (not yet persisted). */
export interface DiscoveredAudioModel extends ModelMapping {
  /** Optional human-readable description from the vendor. */
  description?: string
}

/**
 * One configured audio channel (provider). Secrets never live here — the API
 * key is stored at `channelSecrets.<channelId>`.
 */
export interface ChannelConfig {
  /** Stable channel id (the channelSecrets dict is keyed by it). */
  id: string
  /** Preset provider id this channel was created from ('' = custom). */
  preset: string
  /** Display name shown in the list, panel, and Agent guidance. */
  name: string
  /** Provider base URL. */
  apiUrl: string
  /** The channel's model/voice catalog (alias → upstream id). */
  models: ModelMapping[]
}

/** One built-in provider as the settings card consumes it. */
export interface PresetProviderView {
  id: string
  name: string
  apiUrl: string
  hint: string
  /** Official vendor website, shown as a link in the channel editor. */
  site?: string
  models: ModelMapping[]
}

/** A client → host generate request. */
export interface GenerateAudioRequest {
  mode: AudioMode
  /** User-facing model/voice alias; host maps to upstream id. */
  model: string
  /** TTS text or music/sfx prompt. */
  prompt: string
  /** Optional voice alias for TTS. */
  voice?: string
  /**
   * Extra style/emotion instructions forwarded as the `instructions` field of
   * OpenAI-compatible TTS endpoints (OpenRouter playground exposes the same
   * field); ignored by vendors that do not accept it.
   */
  instructions?: string
  /** Optional preview text for voice-design APIs. */
  previewText?: string
  /** Optional speaking rate / speed multiplier. */
  speed?: number
  /** Requested duration in seconds (music/sfx). */
  duration?: number
  /** MiniMax music lyrics; required for music-3.0 / music-cover unless instrumental. */
  lyrics?: string
  /** Whether MiniMax generates instrumental music (no lyrics/vocals); when true, lyrics may be empty. */
  isInstrumental?: boolean
  /** ElevenLabs SFX: generate a seamless looping sound (loop, eleven_text_to_sound_v2 only). */
  loop?: boolean
  /** ElevenLabs SFX: prompt influence 0-1 (prompt_influence, default 0.3). */
  promptInfluence?: number
  /** Stable Audio random seed (seed, 0-4294967294, default 0 = random). */
  seed?: number
  /** Stable Audio sampling steps (model-dependent: stable-audio-2: 30-100; 2.5/3: 4-8). */
  steps?: number
  /** Stable Audio prompt adherence (cfg_scale 1-25; stable-audio-2 default 7, 2.5/3 default 1). */
  cfgScale?: number
  /** Output format. MiniMax mp3/wav/pcm; ElevenLabs SFX is a codec name mp3/pcm/ulaw/alaw/opus (combined with sample rate and bitrate into output_format). */
  format?: string
  /** Channel this request targets (host falls back to default). */
  channelId?: string
  /** Channel display name snapshot (host-filled). */
  channel?: string
  /** Upstream model id actually sent (host-filled from alias mapping). */
  upstream?: string
  /** Client task id: the host aggregates AbortControllers by taskId to support real cancellation. */
  taskId?: string

  // ---- MiniMax TTS-specific fields (other vendor channels ignore them) ----
  /** MiniMax voice emotion, e.g. happy/sad/angry/nervous/fearful/bored; defaults to the voice's own. */
  emotion?: string
  /** MiniMax volume, range 0-10, default 1. */
  vol?: number
  /** MiniMax pitch shift (semitones), range -12..12, default 0. */
  pitch?: number
  /** MiniMax text normalization toggle (default true). */
  textNormalization?: boolean
  /** MiniMax math-formula reading toggle (default false). */
  latexRead?: boolean
  /** MiniMax pronunciation-dictionary tone entries, elements like "word/(chu3)(li3)" (word with toned pinyin) or "word/dangerous" (word plus a foreign pronunciation). */
  pronunciationTone?: string[]
  /** MiniMax sample rate: 16000/24000/32000/44100, default 32000 (audio_setting.sample_rate); ElevenLabs SFX uses 8000-48000 (combined with format/bitrate into output_format). */
  sampleRate?: number
  /** MiniMax bitrate (bps): 64000-320000, default 128000; ElevenLabs SFX bitrate (kbps): 32/48/64/96/128/192 (combined with format/sample rate into output_format). */
  bitrate?: number
  /** MiniMax channel count: 1 or 2, default 1. */
  audioChannel?: number
  /** MiniMax force CBR encoding (avoid VBR), default false. */
  forceCbr?: boolean
  /** MiniMax subtitle toggle: when true the response carries subtitle text/files. */
  subtitleEnable?: boolean
  /** MiniMax AIGC watermark toggle. */
  aigcWatermark?: boolean
  /** MiniMax language boost (language_boost), e.g. "Chinese-English", depending on model support. */
  languageBoost?: string
  /** MiniMax voice-modification parameters (voice_modify, supported by speech-2.8 and newer). */
  voiceModify?: { pitch?: number; intensity?: number; timbre?: number; soundEffects?: string }
  /** MiniMax dual-voice blend weights (timbre_weights). */
  timbreWeights?: Array<{ voiceId: string; weight: number }>
  /** Save to the library automatically after generation (panel checkbox; the host also merges in the autoSaveToLibrary setting). */
  saveToLibrary?: boolean
}

/** One generated audio, normalized host-side to base64. */
export interface GeneratedAudio {
  /** Raw base64 payload (no data: prefix). */
  b64: string
  /** MIME type, e.g. audio/mpeg. */
  mime: string
  /** Exact encoded byte length. */
  bytes: number
  /** Optional duration in seconds when the API reports one. */
  duration?: number
  /** Same-origin URL served by the host ('' when unavailable). */
  url: string
  /** Stable audio id / file name. */
  id: string
  /** File name inside the audio/ store dir. */
  file: string
  /** Optional voice id returned by a voice-design API. */
  voiceId?: string
}

/** Successful generate outcome. */
export interface GenerateAudioResult {
  outputs: GeneratedAudio[]
  /** Updated host-persisted history, when returned. */
  history?: HistoryEntry[]
  /** Persistence failure after audio was generated. */
  historyError?: string
}

/** One audio reference as the browser consumes it. */
export interface HistoryAudioRef {
  /** Same-origin URL. */
  url: string
  /** MIME type, e.g. audio/mpeg. */
  mime: string
  /** Duration in seconds when known. */
  duration?: number
  /** Optional generated voice id. */
  voiceId?: string
}

/** A saved generation as the browser consumes it. */
export interface HistoryEntry {
  id: string
  createdAt: number
  mode: AudioMode
  model: string
  prompt: string
  voice?: string
  voiceId?: string
  speed?: number
  duration?: number
  format?: string
  /** Voice-design preview text (voice_design). */
  previewText?: string
  audio: HistoryAudioRef[]
  channelId?: string
  channel?: string
  /** Full resolved generation-request snapshot (provenance; no secrets). */
  params?: Record<string, unknown>
}

/** A history entry the client submits for persistence (audio still carries base64). */
export interface HistoryEntryInput {
  id: string
  createdAt: number
  mode: AudioMode
  model: string
  prompt: string
  voice?: string
  voiceId?: string
  speed?: number
  duration?: number
  format?: string
  /** Voice-design preview text (voice_design). */
  previewText?: string
  audio: GeneratedAudio[]
  channelId?: string
  channel?: string
  /** Full resolved generation-request snapshot (provenance; no secrets). */
  params?: Record<string, unknown>
}

// --------------------------------------------------------------- resource library

/** File name / id pair the client hands the host so it can copy a stored audio file. */
export interface LibraryAudioInput {
  /** Audio id (UUID) as stored in the audio/ dir. */
  id: string
  /** File name inside the audio/ dir (e.g. <uuid>.mp3). */
  file: string
  /** MIME type. */
  mime: string
  /** Optional generated voice id (voice_design outputs). */
  voiceId?: string
  /** Optional duration in seconds. */
  duration?: number
}

/** Full provenance of one library resource. */
export interface LibraryProvenance {
  mode: AudioMode
  prompt: string
  /** Channel display name snapshot. */
  channel?: string
  channelId?: string
  /** Provider API base URL (non-secret). */
  apiUrl?: string
  /** Model/voice alias as configured. */
  model?: string
  /** Upstream model/voice id actually sent to the provider. */
  upstream?: string
  /** Voice alias used for TTS. */
  voice?: string
  /** voiceId returned by the provider (voice_design). */
  voiceId?: string
  /** Voice-design preview text (voice_design). */
  previewText?: string
  /** Full resolved generation-request snapshot (no secrets). */
  params?: Record<string, unknown>
}

/** One audio file inside a library entry. */
export interface LibraryFileRef {
  /** Same-origin URL (LIBRARY_API.audio/<rel>). */
  url: string
  /** Relative path under library/ (e.g. voice/male/<id>.mp3). */
  rel: string
  /** MIME type. */
  mime: string
  /** Exact encoded byte length. */
  bytes: number
  /** Duration in seconds when known. */
  duration?: number
  /** Optional generated voice id (voice_design outputs). */
  voiceId?: string
}

/** One curated resource in the library. */
export interface LibraryEntry {
  id: string
  createdAt: number
  type: LibraryType
  /** voice: male/female/custom; tts: the speaking voice key; others: ''. */
  category?: string
  name: string
  tags: string[]
  note?: string
  files: LibraryFileRef[]
  provenance: LibraryProvenance
}

/** Client → host save request (audioFiles reference files in the audio/ dir). */
export interface LibrarySaveRequest {
  audioFiles: LibraryAudioInput[]
  type: LibraryType
  category?: string
  name?: string
  tags?: string[]
  note?: string
  provenance: LibraryProvenance
}

/** Client → host update request (moving type/category relocates files). */
export interface LibraryUpdateRequest {
  id: string
  name?: string
  tags?: string[]
  note?: string
  category?: string
  type?: LibraryType
}

/** Default name length when no name was given. */
export const LIBRARY_NAME_MAX = 40

/** The plugin settings fields edited by the settings card and panel. */
export interface AudiogenConfig {
  enabled?: boolean
  announceToAgent?: boolean
  allowAgentAudioGeneration?: boolean
  channels?: ChannelConfig[]
  channelSecrets?: Record<string, string>
  defaultChannelId?: string
  /** Optional default voice/model alias for quick generation. */
  defaultModel?: string
  /** Add to the library automatically after generation (applies to panel and agent generation; can be unchecked per run). */
  autoSaveToLibrary?: boolean
  /** Max concurrent generations (requests in flight to upstream, including the models of a comparison task). Default 5. */
  maxConcurrentGenerations?: number
}
