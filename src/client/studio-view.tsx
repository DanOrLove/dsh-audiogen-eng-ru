/**
 * Studio view: the generation form (left), result cards (center) and the
 * compact generation history (right). Owns the "Add to library" interactions —
 * a pre-generation checkbox, a per-card save dialog, and a history star —
 * plus a model-comparison mode that runs the same prompt across several
 * models and shows one result group per model.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import type { AudiogenApi } from './api.ts'
import type { AudiogenConfig, AudiogenScope } from './settings-scope.ts'
import { audioModelOptions } from './settings-scope.ts'
import { globalFieldSpecs, overrideRowSpecs, presetLabel, fieldOptionsFor, type FieldSpec } from './field-specs.ts'
import { tt } from './helpers.ts'
import {
  HISTORY_API,
  type AudioMode, type GeneratedAudio, type GenerateAudioRequest, type HistoryAudioRef, type HistoryEntry, type LibraryEntry,
  type VoiceRecommendation, type VoiceRecommendRecord,
} from '../protocol.ts'
import type { ModelOption } from './settings-scope.ts'
import type { CatalogVoice } from '../protocol.ts'
import { AudioPlayer } from './audio-player.tsx'
import { LibrarySaveDialog, type SaveDialogContext } from './library-save-dialog.tsx'
import { CheckIcon, DownloadIcon, StarIcon } from './icons.tsx'
import css from './audio-panel.module.css'

/**
 * whether the model applies to the current mode.
 * - stable-audio-* (Stable Audio family): the official text-to-audio protocol uses the same endpoint for music and
 *   sound effects, so these models apply to both "music generation" and "sound-effect generation"; the official API
 *   does not support TTS (speech synthesis), so they never appear under TTS.
 * - Other models: matched by the category configured in settings; auto (uncategorized) applies to every mode.
 */
function modelSuitableForMode(entry: ModelOption, mode: AudioMode): boolean {
  if (mode === 'voice_design') return false
  if (/^stable-audio-/i.test(entry.alias)) return mode === 'music' || mode === 'sfx'
  if (entry.category === undefined) return true
  if (entry.category === mode) return true
  return entry.category === 'tts' && mode === 'tts'
}

export interface StudioReuse {
  nonce: number
  mode: AudioMode
  voice?: string
  model?: string
  voiceId?: string
}

/** One row of a model-comparison run. */
interface CompareResult {
  model: string
  state: 'waiting' | 'running' | 'done' | 'error' | 'cancelled'
  outputs: GeneratedAudio[]
  error?: string
}

/** A generation task (single model or model comparison): created on submit, non-blocking; cancellable and parallel. */
interface StudioTask {
  id: string
  mode: AudioMode
  kind: 'single' | 'compare'
  prompt?: string
  label: string
  status: 'running' | 'done' | 'failed' | 'cancelled'
  progress: { done: number; total: number; current: string }
  startedAt: number
  finishedAt?: number
  groups: CompareResult[]
  error?: string
}

/** Per-model override value → request field numeric/type conversion (empty values are skipped). */
function overrideSpread(override: Record<string, string>): Partial<GenerateAudioRequest> {
  const out: Partial<GenerateAudioRequest> = {}
  const val = (override.format ?? '').trim()
  if (val !== '') out.format = val
  const num = (key: string): number | undefined => {
    const raw = (override[key] ?? '').trim()
    if (raw === '') return undefined
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : undefined
  }
  const duration = num('duration')
  if (duration !== undefined) out.duration = duration
  const voice = (override.voice ?? '').trim()
  if (voice !== '') out.voice = voice
  const speed = num('speed')
  if (speed !== undefined) out.speed = speed
  const emotion = (override.emotion ?? '').trim()
  if (emotion !== '') out.emotion = emotion
  const sampleRate = num('sampleRate')
  if (sampleRate !== undefined) out.sampleRate = sampleRate
  const bitrate = num('bitrate')
  if (bitrate !== undefined) out.bitrate = bitrate
  const lyrics = (override.lyrics ?? '').trim()
  if (lyrics !== '') out.lyrics = lyrics
  const seed = num('seed')
  if (seed !== undefined) out.seed = seed
  const steps = num('steps')
  if (steps !== undefined) out.steps = steps
  const cfgScale = num('cfgScale')
  if (cfgScale !== undefined) out.cfgScale = cfgScale
  return out
}

/** History grouping tab (All + per mode). */
type HistoryTab = 'all' | AudioMode

/** Generation mode + voice recommendation (prompt → voices; results and records on the right). */
type StudioMode = AudioMode | 'voice_recommend'

function taskIdOf(entry: HistoryEntry): string {
  const params = entry.params as Record<string, unknown> | undefined
  return typeof params?.taskId === 'string' && params.taskId !== '' ? params.taskId : ''
}

function modeLabelOf(mode: StudioMode): string {
  if (mode === 'tts') return tt('mode.tts')
  if (mode === 'music') return tt('mode.music')
  if (mode === 'sfx') return tt('mode.sfx')
  if (mode === 'voice_recommend') return 'Voice recommendation'
  return tt('mode.voiceDesign')
}

/** History time display (YYYY-MM-DD HH:mm). */
function formatClock(timestamp: number): string {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function useConfig(scope: AudiogenScope) {
  const [value, setValue] = useState(scope.getSnapshot().value)
  useEffect(() => scope.subscribe(() => { setValue(scope.getSnapshot().value) }), [scope])
  return value
}

function useHistory(): { entries: HistoryEntry[]; reload: () => void; clear: () => void } {
  const [entries, setEntries] = useState<HistoryEntry[]>([])
  const reload = (): void => {
    void fetch(HISTORY_API.list, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    })
      .then(async response => {
        const body = await response.json() as { ok?: boolean; history?: HistoryEntry[] }
        if (body.ok === true) setEntries(body.history ?? [])
      })
      .catch(() => { /* history is best-effort */ })
  }
  useEffect(() => { reload() }, [])
  const clear = (): void => {
    void fetch(HISTORY_API.clear, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    })
      .then(() => reload())
      .catch(() => { /* best-effort */ })
  }
  return { entries, reload, clear }
}

function dataUrlOf(audio: GeneratedAudio): string {
  return `data:${audio.mime};base64,${audio.b64}`
}

/** Result-card audio source: prefer the same-origin URL (restored history audio has only a URL, no b64); fall back to the data URL when there is none. */
function srcOf(audio: GeneratedAudio): string {
  return audio.url !== '' ? audio.url : dataUrlOf(audio)
}

function fileNameOf(url: string): string {
  try {
    return decodeURIComponent(new URL(url, 'http://localhost').pathname.split('/').pop() ?? '')
  } catch {
    return ''
  }
}

/** Turn a history entry's audio refs into GeneratedAudio-shaped inputs. */
function audioRefsOfEntry(entry: HistoryEntry): GeneratedAudio[] {
  return entry.audio.map(audio => {
    const file = fileNameOf(audio.url)
    return {
      id: file.replace(/\.[a-z0-9]+$/i, ''),
      file,
      url: audio.url,
      mime: audio.mime,
      bytes: 0,
      b64: '',
      ...(audio.duration === undefined ? {} : { duration: audio.duration }),
      ...(audio.voiceId === undefined ? {} : { voiceId: audio.voiceId }),
    }
  })
}

function contextOfEntry(entry: HistoryEntry): SaveDialogContext {
  const voiceId = entry.voiceId ?? entry.audio.find(audio => audio.voiceId !== undefined)?.voiceId
  return {
    mode: entry.mode,
    prompt: entry.prompt,
    ...(entry.voice === undefined ? {} : { voice: entry.voice }),
    ...(voiceId === undefined ? {} : { voiceId }),
    ...(entry.model === undefined ? {} : { model: entry.model }),
    ...(entry.channel === undefined ? {} : { channel: entry.channel }),
    ...(entry.channelId === undefined ? {} : { channelId: entry.channelId }),
    ...(entry.params === undefined ? {} : { params: entry.params }),
  }
}

/** History entry → restore params: prefer the params snapshot; for old records without one, fall back to the entry top-level fields. */
function paramsOfEntry(entry: HistoryEntry): Record<string, unknown> {
  return {
    ...(entry.prompt.trim() !== '' ? { prompt: entry.prompt.trim() } : {}),
    ...(entry.model !== '' ? { model: entry.model } : {}),
    ...(entry.voice === undefined ? {} : { voice: entry.voice }),
    ...(entry.previewText === undefined || entry.previewText.trim() === '' ? {} : { previewText: entry.previewText.trim() }),
    ...(entry.speed === undefined ? {} : { speed: entry.speed }),
    ...(entry.duration === undefined ? {} : { duration: entry.duration }),
    ...(entry.format === undefined ? {} : { format: entry.format }),
    ...(entry.channelId === undefined ? {} : { channelId: entry.channelId }),
    ...(entry.channel === undefined ? {} : { channel: entry.channel }),
    ...(entry.params === undefined ? {} : entry.params),
  }
}

interface SaveDialogState {
  files: GeneratedAudio[]
  context: SaveDialogContext
}

export function StudioView(props: {
  api: AudiogenApi
  scope: AudiogenScope
  config?: AudiogenConfig
  reuse?: StudioReuse | null
  onLibraryChanged: () => void
  showToast: (text: string) => void
}): React.JSX.Element {
  const { api, scope, config, reuse } = props
  const effectiveConfig = useConfig(scope)
  const cfg = (config ?? effectiveConfig)
  const enabled = cfg?.enabled ?? true
  const modelOptions = audioModelOptions(cfg)
  const channels = cfg?.channels ?? []
  const connected = enabled && channels.some(channel => {
    const keyHeld = scope.getSecretSetSnapshot(`channelSecrets.${channel.id}`)
    return channel.apiUrl.trim() !== '' && keyHeld && (channel.models.length > 0 || channel.preset === 'minimax')
  })

  const [mode, setMode] = useState<StudioMode>('tts')
  /** Input content kept per mode (TTS text / music-SFX prompt / voice description / voice requirement); switching modes does not disturb the others. */
  const [promptByMode, setPromptByMode] = useState<Record<StudioMode, string>>({ tts: '', music: '', sfx: '', voice_design: '', voice_recommend: '' })
  const prompt = promptByMode[mode] ?? ''
  const setPrompt = (next: string): void => {
    const target = mode
    setPromptByMode(current => (current[target] === next ? current : { ...current, [target]: next }))
  }
  const [previewText, setPreviewText] = useState('')
  const [model, setModel] = useState('')
  const [voice, setVoice] = useState('')
  const [instructions, setInstructions] = useState('')
  const [voiceCatalog, setVoiceCatalog] = useState<CatalogVoice[]>([])
  const [catalogLoading, setCatalogLoading] = useState(false)
  const [catalogError, setCatalogError] = useState<string | null>(null)
  /** Voice-catalog language: '' follows the UI language, 'all' loads every language. */
  const [catalogLang, setCatalogLang] = useState('')
  /** Custom, scrollable picker state (a native datalist cannot be scrolled). */
  const [voicePickerOpen, setVoicePickerOpen] = useState(false)
  const [voiceQuery, setVoiceQuery] = useState('')
  const [speed, setSpeed] = useState('')
  const [duration, setDuration] = useState('')
  const [lyrics, setLyrics] = useState('')
  const [instrumental, setInstrumental] = useState(false)
  // ElevenLabs SFX parameters
  const [loop, setLoop] = useState(false)
  const [promptInfluence, setPromptInfluence] = useState('')
  const [format, setFormat] = useState('mp3')
  // MiniMax TTS advanced parameters (ignored by other vendors)
  const [emotion, setEmotion] = useState('')
  const [vol, setVol] = useState('')
  const [pitch, setPitch] = useState('')
  const [toneText, setToneText] = useState('')
  const [sampleRate, setSampleRate] = useState('')
  const [bitrate, setBitrate] = useState('')
  const [audioChannel, setAudioChannel] = useState('')
  const [subtitle, setSubtitle] = useState(false)
  // Prompt enhance
  const [enhancing, setEnhancing] = useState(false)
  const [enhancePreview, setEnhancePreview] = useState<string | null>(null)
  // After a mode switch the enhance preview belongs to the old mode; clear it to avoid misuse (the prompt itself is kept per mode).
  useEffect(() => { setEnhancePreview(null) }, [mode])
  // Stable Audio parameters (shown only for Stability channels)
  const [seed, setSeed] = useState('')
  const [steps, setSteps] = useState('')
  const [cfgScale, setCfgScale] = useState('')
  const [error, setError] = useState<string | null>(null)
  // Task list: a task is created on submit and never blocks; several tasks may be in flight at once.
  const [tasks, setTasks] = useState<StudioTask[]>([])
  const tasksRef = useRef<StudioTask[]>([])
  useEffect(() => { tasksRef.current = tasks }, [tasks])
  const taskControllers = useRef(new Map<string, AbortController[]>())
  // Library
  const [saveToLibrary, setSaveToLibrary] = useState(cfg?.autoSaveToLibrary === true)
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set())
  const [saveDialog, setSaveDialog] = useState<SaveDialogState | null>(null)
  // History grouping tab
  const [historyTab, setHistoryTab] = useState<HistoryTab>('all')
  // Model comparison
  /** Comparison mode and the selected comparison models are stored per mode, so restoring a comparison task or switching modes never leaks into another mode. */
  const [compareModeByMode, setCompareModeByMode] = useState<Record<StudioMode, boolean>>({ tts: false, music: false, sfx: false, voice_design: false, voice_recommend: false })
  const compareMode = compareModeByMode[mode] ?? false
  const setCompareMode = (next: boolean): void => {
    const target = mode
    setCompareModeByMode(current => (current[target] === next ? current : { ...current, [target]: next }))
  }
  const [compareModelsByMode, setCompareModelsByMode] = useState<Record<StudioMode, string[]>>({ tts: [], music: [], sfx: [], voice_design: [], voice_recommend: [] })
  const compareModels = compareModelsByMode[mode] ?? []
  const setCompareModels = (next: string[] | ((current: string[]) => string[])): void => {
    const target = mode
    setCompareModelsByMode(current => {
      const previous = current[target] ?? []
      const updated = typeof next === 'function' ? next(previous) : next
      return updated === previous ? current : { ...current, [target]: updated }
    })
  }
  // Per-model parameter overrides (empty = automatically inherit the global value)
  const [overrides, setOverrides] = useState<Record<string, Record<string, string>>>({})
  const { entries, reload, clear } = useHistory()
  // Vendor/channel selection for voice-design mode (default channel)
  const [designChannelId, setDesignChannelId] = useState('')

  const isMiniMaxChannel = useMemo(() => {
    const target = channels.find(candidate => candidate.id === modelOptions.defaultChannelId) ?? channels[0]
    return target !== undefined && (target.preset === 'minimax' || /minimax/i.test(target.apiUrl))
  }, [channels, modelOptions.defaultChannelId])

  useEffect(() => {
    if (channels.length === 0) return
    if (designChannelId === '' || !channels.some(candidate => candidate.id === designChannelId)) {
      setDesignChannelId(modelOptions.defaultChannelId ?? channels[0]!.id)
    }
  }, [channels, modelOptions.defaultChannelId, designChannelId])

  // ---- Voice recommendation (left-side "Voice recommendation" mode: prompt → candidate voices; results and records on the right) ----
  const [recommendChannelId, setRecommendChannelId] = useState('')
  useEffect(() => {
    if (channels.length === 0) return
    if (recommendChannelId === '' || !channels.some(candidate => candidate.id === recommendChannelId)) {
      setRecommendChannelId(modelOptions.defaultChannelId ?? channels[0]!.id)
    }
  }, [channels, modelOptions.defaultChannelId, recommendChannelId])
  const [recommendTopK, setRecommendTopK] = useState(5)
  const [recommending, setRecommending] = useState(false)
  const [recommendError, setRecommendError] = useState<string | null>(null)
  const [recommendResult, setRecommendResult] = useState<{
    channelId: string
    channel: string
    requirement: string
    candidateCount: number
    voices: VoiceRecommendation[]
  } | null>(null)
  /** Recommendation records on the right (shared host storage with the voice-management page and agent action=recommend). */
  const [recommendRecords, setRecommendRecords] = useState<VoiceRecommendRecord[]>([])
  const loadRecommendRecords = (): void => {
    void api.voiceRecommendHistory(30)
      .then(response => setRecommendRecords(response.entries ?? []))
      .catch(() => { /* best-effort */ })
  }
  useEffect(() => { loadRecommendRecords() }, [api]) // eslint-disable-line react-hooks/exhaustive-deps

  const recommendVoice = async (): Promise<void> => {
    const text = prompt.trim()
    if (text === '') {
      setRecommendError('Describe the voice you want first, e.g. "clear, sweet 17-year-old female voice for a lively heroine".')
      return
    }
    if (recommendChannelId === '') {
      setRecommendError('Select a channel first (add one in Settings and fill in the API URL and key).')
      return
    }
    setRecommending(true)
    setRecommendError(null)
    setRecommendResult(null)
    try {
      const response = await api.voiceRecommend({ channel: recommendChannelId, requirement: text, top_k: recommendTopK })
      if (response.ok) {
        setRecommendResult({
          channelId: recommendChannelId,
          channel: response.channel ?? '',
          requirement: text,
          candidateCount: response.candidate_count ?? 0,
          voices: response.recommendations ?? [],
        })
        void loadRecommendRecords()
        props.showToast('Recommendation complete; recorded under "Recommendation records" on the right')
      } else {
        setRecommendError(response.message ?? 'Voice recommendation failed')
      }
    } catch (err) {
      setRecommendError(err instanceof Error ? err.message : String(err))
    } finally {
      setRecommending(false)
    }
  }

  /** Reuse a voice from a recommendation/record: switch back to TTS and fill in the voice and model. */
  const reuseRecommendVoice = (voiceId: string, channelId: string): void => {
    const channel = channels.find(item => item.id === channelId)
    const ttsModel = channel?.models.find(candidate => candidate.category === 'tts' || /tts|speech|voice|t2a/i.test(candidate.alias))
    setMode('tts')
    setVoice(voiceId)
    if (ttsModel !== undefined && ttsModel.alias !== '') setModel(ttsModel.alias)
  }

  const removeRecommendRecord = async (id: string): Promise<void> => {
    await api.voiceRecommendHistoryRemove(id).catch(() => { /* best-effort */ })
    loadRecommendRecords()
  }

  const visibleModels = useMemo(() => {
    if (mode === 'voice_design' || mode === 'voice_recommend') return []
    return modelOptions.models
      .filter(entry => modelSuitableForMode(entry, mode))
      .map(entry => entry.alias)
  }, [modelOptions.models, mode])

  // The channel preset of the current model (single-model mode); in comparison mode it is the set of channels of the selected models.
  /** Channel backing the currently selected model (the voice catalog is per channel). */
  const currentChannelId = useMemo(() => {
    const picked = modelOptions.models.find(entry => entry.alias === model)
      ?? modelOptions.models.find(entry => entry.alias === (visibleModels[0] ?? ''))
    return picked?.channelId ?? ''
  }, [modelOptions.models, model, visibleModels])

  /** Voices matching the picker's search box (title or id). */
  const filteredVoices = useMemo(() => {
    const query = voiceQuery.trim().toLowerCase()
    if (query === '') return voiceCatalog
    return voiceCatalog.filter(entry => entry.title.toLowerCase().includes(query) || entry.id.toLowerCase().includes(query))
  }, [voiceCatalog, voiceQuery])

  /** Load the provider's public voice catalog so Voice becomes a picker. */
  const loadVoiceCatalog = async (): Promise<void> => {
    if (currentChannelId === '' || catalogLoading) return
    setCatalogLoading(true)
    setCatalogError(null)
    try {
      const uiTag = typeof document === 'undefined' ? '' : document.documentElement.lang.split('-')[0]!.toLowerCase()
      const tag = catalogLang !== '' ? catalogLang : (uiTag === 'ru' || uiTag === 'en' ? uiTag : '')
      const result = await api.voiceCatalog({
        channel: currentChannelId,
        ...(tag === '' || tag === 'all' ? {} : { language: tag }),
        limit: 150,
      })
      if (result.ok) {
        setVoiceCatalog(result.voices ?? [])
        setVoiceQuery('')
        setVoicePickerOpen(true)
      } else {
        setCatalogError(result.message ?? 'voice catalog unavailable')
      }
    } catch (error) {
      setCatalogError(error instanceof Error ? error.message : String(error))
    } finally {
      setCatalogLoading(false)
    }
  }

  const currentPreset = useMemo(() => {
    if (mode === 'voice_design') return channels.find(candidate => candidate.id === designChannelId)?.preset ?? ''
    if (mode === 'voice_recommend') return channels.find(candidate => candidate.id === recommendChannelId)?.preset ?? ''
    const picked = modelOptions.models.find(entry => entry.alias === model) ?? modelOptions.models.find(entry => entry.alias === (visibleModels[0] ?? ''))
    return picked?.preset ?? ''
  }, [mode, model, visibleModels, modelOptions.models, channels, designChannelId, recommendChannelId])

  const fieldPresets = useMemo(() => {
    if (mode === 'voice_design') return []
    if (compareMode) {
      const presets: string[] = []
      for (const alias of compareModels) {
        const entry = modelOptions.models.find(candidate => candidate.alias === alias)
        if (entry !== undefined && !presets.includes(entry.preset)) presets.push(entry.preset)
      }
      if (presets.length === 0) return [currentPreset].filter(value => value !== '')
      return presets
    }
    return [currentPreset].filter(value => value !== '')
  }, [mode, compareMode, compareModels, modelOptions.models, currentPreset])

  // Compute the global fields by (mode × channel set): comparison mode keeps only shared fields; unique ones live in the override matrix.
  const globalSpecs = useMemo(() => globalFieldSpecs(mode, fieldPresets), [mode, fieldPresets])

  // ElevenLabs SFX: pcm/ulaw/alaw carry no bitrate and ulaw/alaw only support 8000Hz — hide inapplicable parameters per selected format so no illegal output_format is combined.
  const effectiveSpecs = useMemo(() => {
    if (mode !== 'sfx') return globalSpecs
    const elevenOnly = fieldPresets.length > 0 && fieldPresets.every(preset => preset.toLowerCase() === 'elevenlabs')
    if (!elevenOnly) return globalSpecs
    const codec = format.trim().toLowerCase()
    if (codec === 'ulaw' || codec === 'alaw') return globalSpecs.filter(spec => spec.key !== 'sampleRate' && spec.key !== 'bitrate')
    if (codec === 'pcm') return globalSpecs.filter(spec => spec.key !== 'bitrate')
    return globalSpecs
  }, [mode, fieldPresets, format, globalSpecs])

  // The model dropdown is grouped by channel.
  const groupedModels = useMemo(() => {
    const groups: Array<{ channelId: string; channelName: string; models: Array<{ alias: string }> }> = []
    for (const entry of modelOptions.models) {
      let group = groups.find(candidate => candidate.channelId === entry.channelId)
      if (group === undefined) {
        group = { channelId: entry.channelId, channelName: entry.channelName, models: [] }
        groups.push(group)
      }
      group.models.push({ alias: entry.alias })
    }
    return groups.map(group => ({ ...group, models: group.models.filter(entry => visibleModels.includes(entry.alias)) })).filter(group => group.models.length > 0)
  }, [modelOptions.models, visibleModels])

  useEffect(() => {
    if (visibleModels.length > 0 && !visibleModels.includes(model)) {
      setModel(visibleModels[0]!)
    }
  }, [visibleModels, model])

  // Clear comparison results on mode switch (the parameters mean something else now)
  useEffect(() => {
    setCompareModels(current => current.filter(item => visibleModels.includes(item)))
  }, [mode, visibleModels])

  // When entering comparison mode, make sure at least 2 valid models are selected
  useEffect(() => {
    if (!compareMode) return
    setCompareModels(current => {
      const valid = current.filter(item => visibleModels.includes(item))
      const rest = visibleModels.filter(item => !valid.includes(item))
      while (valid.length < 2 && rest.length > 0) valid.push(rest.shift()!)
      return valid
    })
  }, [compareMode, visibleModels])

  // "Use this voice" backfill from the library
  useEffect(() => {
    if (reuse === undefined || reuse === null) return
    setMode(reuse.mode)
    if (reuse.voiceId !== undefined || reuse.voice !== undefined) setVoice(reuse.voiceId ?? reuse.voice ?? '')
    if (reuse.model !== undefined && reuse.model !== '') setModel(reuse.model)
  }, [reuse?.nonce])

  /** Voice-recommendation mode never generates: generation requests are always narrowed to an audio mode (never triggered at runtime). */
  const genMode: AudioMode = mode === 'voice_recommend' ? 'tts' : mode

  /** Build the shared generation request for one model. */
  const requestOf = (modelName: string): GenerateAudioRequest => ({
    mode: genMode,
    model: modelName,
    prompt: prompt.trim(),
    saveToLibrary,
    ...(mode === 'voice_design' && designChannelId !== '' ? { channelId: designChannelId } : {}),
    ...(previewText.trim() !== '' ? { previewText: previewText.trim() } : {}),
    ...(voice.trim() !== '' ? { voice: voice.trim() } : {}),
    ...(instructions.trim() !== '' ? { instructions: instructions.trim() } : {}),
    ...(speed.trim() !== '' ? { speed: Number(speed) } : {}),
    ...(duration.trim() !== '' ? { duration: Number(duration) } : {}),
    ...(lyrics.trim() !== '' ? { lyrics: lyrics.trim() } : {}),
    ...(instrumental ? { isInstrumental: true } : {}),
    ...(loop ? { loop: true } : {}),
    ...(promptInfluence.trim() !== '' ? { promptInfluence: Number(promptInfluence) } : {}),
    ...(format.trim() !== '' ? { format: format.trim() } : {}),
    ...(emotion.trim() !== '' ? { emotion: emotion.trim() } : {}),
    ...(vol.trim() !== '' ? { vol: Number(vol) } : {}),
    ...(pitch.trim() !== '' ? { pitch: Number(pitch) } : {}),
    ...(toneText.trim() !== '' ? { pronunciationTone: toneText.split('\n').map(item => item.trim()).filter(item => item !== '') } : {}),
    ...(sampleRate.trim() !== '' ? { sampleRate: Number(sampleRate) } : {}),
    ...(bitrate.trim() !== '' ? { bitrate: Number(bitrate) } : {}),
    ...(audioChannel.trim() !== '' ? { audioChannel: Number(audioChannel) } : {}),
    ...(subtitle ? { subtitleEnable: true } : {}),
    ...(seed.trim() !== '' ? { seed: Number(seed) } : {}),
    ...(steps.trim() !== '' ? { steps: Number(steps) } : {}),
    ...(cfgScale.trim() !== '' ? { cfgScale: Number(cfgScale) } : {}),
  })

  const applyResponse = (response: Awaited<ReturnType<AudiogenApi['generate']>>): GeneratedAudio[] => {
    const generated = response.outputs ?? []
    if ((response.resources?.length ?? 0) > 0 && saveToLibrary) {
      setSavedIds(current => new Set([...current, ...generated.map(item => item.id)]))
      props.showToast('Saved to the library')
      props.onLibraryChanged()
    }
    // Engine fallback note (e.g. automatically generated as instrumental when no lyrics were provided); shown last so it is not overwritten.
    if (response.note !== undefined && response.note.trim() !== '') props.showToast(response.note)
    reload()
    return generated
  }

  const patchTask = (taskId: string, fn: (task: StudioTask) => StudioTask): void => {
    setTasks(current => current.map(task => task.id === taskId ? fn(task) : task))
  }

  /** Submit creates a task: non-blocking, more generations can be started; concurrency is controlled by the host max-concurrent-generations gate. */
  const submit = (): void => {
    if (prompt.trim() === '') {
      setError(tt('prompt.required'))
      return
    }
    const isCompare = compareMode && needModel
    const models = isCompare ? (compareModels.length >= 2 ? compareModels : visibleModels.slice(0, 2)) : []
    if (isCompare && models.length < 2) {
      setError('Select at least 2 models to compare')
      return
    }
    const singleModel = isCompare ? '' : (model || visibleModels[0] || '')
    if (!isCompare && singleModel === '') {
      setError('No models available for the current mode')
      return
    }
    setError(null)
    const taskId = `t-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const planModels = isCompare ? models : [singleModel]
    // Parameter snapshot: later form changes do not affect this run; each model then layers its own overrides on top.
    const plan = planModels.map(modelName => ({
      model: modelName,
      request: { ...requestOf(modelName), taskId, ...overrideSpread(overrides[modelName] ?? {}) },
    }))
    const task: StudioTask = {
      id: taskId,
      mode: genMode,
      prompt: prompt.trim(),
      kind: isCompare ? 'compare' : 'single',
      label: isCompare ? `Compare ${models.join(' / ')}` : singleModel,
      status: 'running',
      progress: { done: 0, total: plan.length, current: '' },
      startedAt: Date.now(),
      groups: planModels.map(modelName => ({ model: modelName, state: 'waiting' as const, outputs: [] as GeneratedAudio[] })),
    }
    setTasks(current => [task, ...current])
    void runTask(taskId, plan)
  }

  /** Run one task: launch in parallel (throttled by the host gate), write progress back; cancellable. */
  const runTask = async (taskId: string, plan: Array<{ model: string; request: GenerateAudioRequest }>): Promise<void> => {
    const controllers: AbortController[] = []
    taskControllers.current.set(taskId, controllers)
    const taskIsFinished = (): 'running' | 'cancelled' | 'pending' => {
      const task = tasksRef.current.find(candidate => candidate.id === taskId)
      if (task === undefined) return 'pending'
      if (task.status === 'cancelled') return 'cancelled'
      return 'running'
    }
    await Promise.allSettled(plan.map(async (step) => {
      const controller = new AbortController()
      controllers.push(controller)
      patchTask(taskId, task => ({
        ...task,
        progress: { ...task.progress, current: step.model },
        groups: task.groups.map(group => group.model === step.model ? { ...group, state: 'running' as const, error: undefined } : group),
      }))
      try {
        const response = await api.generate(step.request, controller.signal)
        if (!response.ok) throw new Error(response.message ?? 'Generation failed')
        const generated = applyResponse(response)
        patchTask(taskId, task => ({
          ...task,
          groups: task.groups.map(group => group.model === step.model ? { ...group, state: 'done' as const, outputs: generated } : group),
        }))
      } catch (err) {
        if (controller.signal.aborted === true || taskIsFinished() === 'cancelled') {
          patchTask(taskId, task => ({
            ...task,
            groups: task.groups.map(group => group.model === step.model ? { ...group, state: 'cancelled' as const, error: undefined } : group),
          }))
        } else {
          patchTask(taskId, task => ({
            ...task,
            groups: task.groups.map(group => group.model === step.model
              ? { ...group, state: 'error' as const, error: err instanceof Error ? err.message : String(err) }
              : group),
          }))
        }
      } finally {
        patchTask(taskId, task => ({ ...task, progress: { ...task.progress, done: task.progress.done + 1, current: '' } }))
      }
    }))
    taskControllers.current.delete(taskId)
    setTasks(current => current.map(task => {
      if (task.id !== taskId) return task
      if (task.status === 'cancelled') return { ...task, finishedAt: task.finishedAt ?? Date.now() }
      const done = task.groups.filter(group => group.state === 'done').length
      const failed = task.groups.filter(group => group.state === 'error').length
      const cancelled = task.groups.filter(group => group.state === 'cancelled').length
      if (done > 0) return { ...task, status: 'done', finishedAt: Date.now() }
      if (cancelled === task.groups.length) return { ...task, status: 'cancelled', finishedAt: Date.now() }
      return {
        ...task,
        status: 'failed',
        finishedAt: Date.now(),
        error: failed > 0 ? task.groups.filter(group => group.state === 'error').map(group => `"${group.model}": ${group.error ?? ''}`).join('; ') : 'Generation failed',
      }
    }))
  }

  /** Cancel a task: abort the in-flight local fetch plus the host upstream request; the remaining models are skipped. */
  const cancelTask = (taskId: string): void => {
    for (const controller of taskControllers.current.get(taskId) ?? []) controller.abort()
    void api.cancelTask(taskId)
    patchTask(taskId, task => ({
      ...task,
      status: 'cancelled',
      finishedAt: Date.now(),
      progress: { ...task.progress, current: '' },
      groups: task.groups.map(group => group.state === 'waiting' || group.state === 'running'
        ? { ...group, state: 'cancelled' as const, error: undefined }
        : group),
    }))
  }

  const removeTask = (taskId: string): void => {
    setTasks(current => current.filter(task => task.id !== taskId))
  }

  /** Backfill the form from history params (like the "restore" action in AI image generation): reuse config + prompt in one click.
   *  compareModelsRestore: a comparison task restores into comparison mode; overridesRestore is rebuilt from each model params diff;
   *  restoredGroups: put the history audio back into the results column as "completed tasks", ready to play/download without regenerating. */
  const restoreFromParams = (params: Record<string, unknown>, modeValue: AudioMode, singleModel: string, compareModelsRestore?: string[], overridesRestore?: Record<string, Record<string, string>>, restoredGroups?: Array<{ model: string; audio: GeneratedAudio[] }>): void => {
    const str = (key: string): string | undefined => {
      const v = params[key]
      return typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined
    }
    const num = (key: string): number | undefined => {
      const v = params[key]
      if (typeof v === 'number' && Number.isFinite(v)) return v
      if (typeof v === 'string' && v.trim() !== '') {
        const parsed = Number(v)
        return Number.isFinite(parsed) ? parsed : undefined
      }
      return undefined
    }
    const bool = (key: string): boolean | undefined => typeof params[key] === 'boolean' ? params[key] as boolean : undefined
    setMode(modeValue)
    const promptValue = str('prompt')
    if (promptValue !== undefined) {
      // Write directly into the restored mode own slot (the closure mode is still the old value at this point).
      setPromptByMode(current => (current[modeValue] === promptValue ? current : { ...current, [modeValue]: promptValue }))
    }
    const modelValue = str('model') ?? singleModel
    if (modelValue !== '') setModel(modelValue)
    // Write directly into the restored mode own slot (the closure mode is still the old value here).
    if (compareModelsRestore !== undefined && compareModelsRestore.length > 0) {
      setCompareModeByMode(current => ({ ...current, [modeValue]: true }))
      setCompareModelsByMode(current => ({ ...current, [modeValue]: compareModelsRestore }))
    } else {
      setCompareModeByMode(current => ({ ...current, [modeValue]: false }))
    }
    const voiceValue = str('voice')
    if (voiceValue !== undefined) setVoice(voiceValue)
    const speedValue = num('speed')
    if (speedValue !== undefined) setSpeed(String(speedValue))
    const durationValue = num('duration')
    if (durationValue !== undefined) setDuration(String(durationValue))
    const formatValue = str('format')
    if (formatValue !== undefined) setFormat(formatValue)
    const lyricsValue = str('lyrics')
    if (lyricsValue !== undefined) setLyrics(lyricsValue)
    const instrumentalValue = bool('isInstrumental')
    if (instrumentalValue !== undefined) setInstrumental(instrumentalValue)
    const loopValue = bool('loop')
    if (loopValue !== undefined) setLoop(loopValue)
    const influenceValue = num('promptInfluence')
    if (influenceValue !== undefined) setPromptInfluence(String(influenceValue))
    const emotionValue = str('emotion')
    if (emotionValue !== undefined) setEmotion(emotionValue)
    const volValue = num('vol')
    if (volValue !== undefined) setVol(String(volValue))
    const pitchValue = num('pitch')
    if (pitchValue !== undefined) setPitch(String(pitchValue))
    const instructionsValue = str('instructions')
    if (instructionsValue !== undefined) setInstructions(instructionsValue)
    if (Array.isArray(params.pronunciationTone)) {
      setToneText(params.pronunciationTone.filter((item): item is string => typeof item === 'string').join('\n'))
    }
    const sampleRateValue = num('sampleRate')
    if (sampleRateValue !== undefined) setSampleRate(String(sampleRateValue))
    const bitrateValue = num('bitrate')
    if (bitrateValue !== undefined) setBitrate(String(bitrateValue))
    const channelValue = num('audioChannel')
    if (channelValue !== undefined) setAudioChannel(String(channelValue))
    const subtitleValue = bool('subtitleEnable')
    if (subtitleValue !== undefined) setSubtitle(subtitleValue)
    const seedValue = num('seed')
    if (seedValue !== undefined) setSeed(String(seedValue))
    const stepsValue = num('steps')
    if (stepsValue !== undefined) setSteps(String(stepsValue))
    const cfgValue = num('cfgScale')
    if (cfgValue !== undefined) setCfgScale(String(cfgValue))
    const previewValue = str('previewText')
    if (previewValue !== undefined) setPreviewText(previewValue)
    else if (modeValue === 'voice_design') setPreviewText('')
    const channelIdValue = str('channelId')
    if (channelIdValue !== undefined && modeValue === 'voice_design') setDesignChannelId(channelIdValue)
    // Restoring a comparison task rebuilds the per-model overrides (each model params diffed against the first entry); a single-entry restore clears the overrides.
    setOverrides(overridesRestore ?? {})
    // Put the history audio back into the results column as "completed tasks" (no regeneration; play/download straight from the same-origin URL).
    if (restoredGroups !== undefined && restoredGroups.length > 0) {
      const now = Date.now()
      const total = restoredGroups.reduce((sum, group) => sum + group.audio.length, 0)
      const restoredTask: StudioTask = {
        id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        mode: modeValue,
        kind: restoredGroups.length > 1 ? 'compare' : 'single',
        prompt: promptValue ?? '',
        label: restoredGroups.length > 1 ? `Compare ${restoredGroups.map(group => group.model).join(' / ')}` : restoredGroups[0]!.model,
        status: 'done',
        progress: { done: total, total, current: '' },
        startedAt: now,
        finishedAt: now,
        groups: restoredGroups.map(group => ({ model: group.model, state: 'done' as const, outputs: group.audio })),
      }
      setTasks(current => [restoredTask, ...current])
    }
    props.showToast(restoredGroups !== undefined && restoredGroups.length > 0 ? 'Config and audio restored (history results are back in the middle column)' : 'The generation config was restored; you can generate again right away')
  }

  /** History audio reference → audio object usable by result cards (reuses the same-origin URL, no regeneration). */
  const historyAudioToGenerated = (entryId: string, refs: HistoryAudioRef[]): GeneratedAudio[] =>
    refs.map((ref, index) => ({
      id: `${entryId}-${index}`,
      file: '',
      b64: '',
      mime: ref.mime,
      bytes: 0,
      url: ref.url,
      ...(ref.voiceId === undefined ? {} : { voiceId: ref.voiceId }),
    }))

  /** Rebuild per-model overrides from comparison history entries: the first entry is the global baseline; fields where other entries differ become overrides. */
  const overridesOfCompare = (models: Array<{ model: string; entry: HistoryEntry }>): Record<string, Record<string, string>> => {
    const base = (models[0]?.entry.params ?? {}) as Record<string, unknown>
    const out: Record<string, Record<string, string>> = {}
    for (const item of models.slice(1)) {
      const params = (item.entry.params ?? {}) as Record<string, unknown>
      const diff: Record<string, string> = {}
      for (const [key, value] of Object.entries(params)) {
        if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') continue
        if (key === 'taskId' || key === 'upstream') continue
        if (typeof base[key] === typeof value && String(base[key]) === String(value)) continue
        diff[key] = String(value)
      }
      if (Object.keys(diff).length > 0) out[item.model] = diff
    }
    return out
  }

  /** Call host enhancement (agent default model); preview the result before applying it. */
  const runEnhance = async (): Promise<void> => {
    if (prompt.trim() === '') {
      setError('Enter text/prompt first, then click Enhance')
      return
    }
    setEnhancing(true)
    setError(null)
    try {
      const result = await api.enhancePrompt(prompt.trim(), mode)
      if (result.ok !== true || result.enhanced === undefined || result.enhanced.trim() === '') {
        setError(result.message ?? 'Enhancement failed; retry later')
        return
      }
      setEnhancePreview(result.enhanced.trim())
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setEnhancing(false)
    }
  }

  /** Delete history records (a comparison task card deletes every model entry of that task). */
  const deleteHistoryEntries = async (ids: string[]): Promise<void> => {
    try {
      for (const id of ids) await api.removeHistory(id)
    } catch {
      // best-effort
    }
    reload()
  }

  const openSaveDialog = (files: GeneratedAudio[], context: SaveDialogContext): void => {
    setSaveDialog({ files, context })
  }

  /** Render one form control from the field spec (channel/mode aware: the field set comes from globalSpecs). */
  const renderField = (spec: FieldSpec): React.JSX.Element => {
    const common = { className: css.input, disabled: false }
    switch (spec.key) {
      case 'voice': {
        const catalogAvailable = currentPreset === 'custom' || currentPreset === 'openai' || currentPreset === ''
        return (
          <div className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <input
                className={css.input}
                list="audiogen-voice-catalog"
                value={voice}
                onChange={event => setVoice(event.target.value)}
                placeholder={currentPreset === 'minimax' ? 'male-qn-qingse / female-shaonv' : 'provider default / voice id'}
                style={{ flex: 1 }}
              />
              {catalogAvailable ? (
                <button
                  type="button"
                  className={css.ghostButton}
                  onClick={() => {
                    if (voiceCatalog.length > 0) {
                      setVoiceQuery('')
                      setVoicePickerOpen(open => !open)
                    } else {
                      void loadVoiceCatalog()
                    }
                  }}
                  disabled={catalogLoading}
                  title="Load the provider's public voice list (Fish Audio) and pick from it"
                >
                  {catalogLoading ? '…' : voicePickerOpen ? 'Hide voices' : voiceCatalog.length > 0 ? `Voices (${voiceCatalog.length})` : 'Load voices'}
                </button>
              ) : null}
            </div>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <select
                className={css.input}
                value={catalogLang}
                onChange={event => setCatalogLang(event.target.value)}
                title="Language filter for the voice catalog"
                style={{ width: 'auto' }}
              >
                <option value="">Auto</option>
                <option value="ru">Русский</option>
                <option value="en">English</option>
                <option value="all">All languages</option>
              </select>
              <span className={css.hint}>{voiceCatalog.length === 0 ? 'Empty field = provider default' : `${voiceCatalog.length} voices loaded`}</span>
            </div>
            {voicePickerOpen && voiceCatalog.length > 0 ? (
              <div className={css.voicePicker}>
                <div className={css.voiceSearchRow}>
                  <input
                    className={css.input}
                    value={voiceQuery}
                    autoFocus
                    placeholder="Search voices…"
                    onChange={event => setVoiceQuery(event.target.value)}
                    onKeyDown={event => { if (event.key === 'Escape') setVoicePickerOpen(false) }}
                  />
                </div>
                <div className={css.voiceOptions} role="listbox" aria-label="Provider voices">
                  {filteredVoices.length === 0 ? (
                    <span className={css.hint} style={{ padding: '8px' }}>No voice matches “{voiceQuery}”.</span>
                  ) : filteredVoices.map(entry => (
                    <button
                      type="button"
                      key={entry.id}
                      role="option"
                      aria-selected={entry.id === voice}
                      data-active={entry.id === voice ? 'true' : undefined}
                      className={css.voiceOption}
                      title={entry.id}
                      onClick={() => { setVoice(entry.id); setVoicePickerOpen(false) }}
                    >
                      <span className={css.voiceTitle}>{entry.title}</span>
                      <span className={css.voiceMeta}>
                        {[entry.gender, entry.languages.slice(0, 2).join('/')].filter(part => part !== '').join(' · ')}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            {catalogError === null ? null : <span className={css.hint}>{catalogError}</span>}
          </div>
        )
      }
      case 'instructions':
        return (
          <label className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <input className={css.input} value={instructions} onChange={event => setInstructions(event.target.value)} placeholder={spec.placeholder} />
          </label>
        )
      case 'speed':
        return (
          <label className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <input className={css.input} type="number" step={spec.step ?? 0.1} min={spec.min} max={spec.max} value={speed} onChange={event => setSpeed(event.target.value)} placeholder={spec.placeholder} />
          </label>
        )
      case 'duration':
        return (
          <label className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <input className={css.input} type="number" step={spec.step ?? 1} min={spec.min} max={spec.max} value={duration} onChange={event => setDuration(event.target.value)} placeholder={spec.placeholder} />
          </label>
        )
      case 'format':
        return (
          <label className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <select className={css.input} value={format} onChange={event => setFormat(event.target.value)}>
              {(spec.options ?? ['mp3', 'wav', 'pcm']).map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
        )
      case 'lyrics':
        return (
          <label className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <textarea
              className={css.textarea}
              disabled={instrumental}
              value={lyrics}
              onChange={event => setLyrics(event.target.value)}
              placeholder={instrumental ? 'No lyrics needed in instrumental mode' : 'First stanza…\n\nSecond stanza…'}
            />
          </label>
        )
      case 'instrumental':
        return (
          <div className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <div className={css.radioGroup}>
              <label className={css.radioOption} data-active={instrumental ? 'true' : 'false'}>
                <input type="radio" name="instrumental" checked={instrumental} onChange={() => setInstrumental(true)} />
                <span>Yes</span>
              </label>
              <label className={css.radioOption} data-active={instrumental ? 'false' : 'true'}>
                <input type="radio" name="instrumental" checked={!instrumental} onChange={() => setInstrumental(false)} />
                <span>No</span>
              </label>
            </div>
          </div>
        )
      case 'sampleRate':
        return (
          <label className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <select className={css.input} value={sampleRate} onChange={event => setSampleRate(event.target.value)}>
              <option value="">{spec.placeholder ?? 'Default'}</option>
              {(spec.options ?? []).map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
        )
      case 'bitrate':
        return (
          <label className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <select className={css.input} value={bitrate} onChange={event => setBitrate(event.target.value)}>
              <option value="">{spec.placeholder ?? 'Default'}</option>
              {(spec.options ?? []).map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
        )
      case 'audioChannel':
        return (
          <label className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <select className={css.input} value={audioChannel} onChange={event => setAudioChannel(event.target.value)}>
              <option value="">Default (1)</option>
              <option value="1">1</option>
              <option value="2">2</option>
            </select>
          </label>
        )
      case 'emotion':
        return (
          <label className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <input className={css.input} value={emotion} onChange={event => setEmotion(event.target.value)} placeholder={spec.placeholder} />
          </label>
        )
      case 'vol':
        return (
          <label className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <input className={css.input} type="number" min={spec.min} max={spec.max} step={spec.step ?? 0.5} value={vol} onChange={event => setVol(event.target.value)} placeholder={spec.placeholder} />
          </label>
        )
      case 'pitch':
        return (
          <label className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <input className={css.input} type="number" min={spec.min} max={spec.max} value={pitch} onChange={event => setPitch(event.target.value)} placeholder={spec.placeholder} />
          </label>
        )
      case 'toneText':
        return (
          <label className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <textarea className={css.textarea} value={toneText} onChange={event => setToneText(event.target.value)} placeholder={spec.placeholder} />
          </label>
        )
      case 'subtitle':
        return (
          <label className={css.checkbox} key={spec.key} title={spec.hint}>
            <input type="checkbox" checked={subtitle} onChange={event => setSubtitle(event.target.checked)} />
            <span>{spec.label}</span>
          </label>
        )
      case 'loop':
        return (
          <div className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <div className={css.radioGroup}>
              <label className={css.radioOption} data-active={loop ? 'true' : 'false'}>
                <input type="radio" name="loop" checked={loop} onChange={() => setLoop(true)} />
                <span>Yes</span>
              </label>
              <label className={css.radioOption} data-active={loop ? 'false' : 'true'}>
                <input type="radio" name="loop" checked={!loop} onChange={() => setLoop(false)} />
                <span>No</span>
              </label>
            </div>
          </div>
        )
      case 'promptInfluence':
        return (
          <label className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <input className={css.input} type="number" step={spec.step ?? 0.1} min={spec.min} max={spec.max} value={promptInfluence} onChange={event => setPromptInfluence(event.target.value)} placeholder={spec.placeholder} />
          </label>
        )
      case 'seed':
      case 'steps':
      case 'cfgScale': {
        const value = spec.key === 'seed' ? seed : spec.key === 'steps' ? steps : cfgScale
        const setter = spec.key === 'seed' ? setSeed : spec.key === 'steps' ? setSteps : setCfgScale
        // Numeric inputs in the override matrix share one state (the cfgScale arg key is cfg_scale).
        return (
          <label className={css.label} key={spec.key} title={spec.hint}>
            <span>{spec.label}</span>
            <input {...common} type="number" step={spec.step ?? 1} min={spec.min} max={spec.max} value={String(value)} placeholder={spec.placeholder} onChange={event => setter(event.target.value)} />
          </label>
        )
      }
      default:
        return <span key={spec.key}>{spec.label}</span>
    }
  }

  const onDialogSaved = (entry: LibraryEntry): void => {
    if (saveDialog !== null) {
      setSavedIds(current => new Set([...current, ...saveDialog.files.map(file => file.id)]))
    }
    setSaveDialog(null)
    props.showToast(`Saved "${entry.name}"`)
    props.onLibraryChanged()
  }

  /** One result card (single mode shares it with the compare groups). */
  const renderAudioCard = (audio: GeneratedAudio, index: number, label: string, contextModel: string): React.JSX.Element => {
    const saved = savedIds.has(audio.id)
    return (
      <div className={css.audioCard} key={`${label}-${audio.id}`} data-saved={saved ? 'true' : 'false'}>
        <div className={css.audioCardHead}>
          {audio.voiceId !== undefined ? <span className={css.voiceIdChip} title="New voice ID">New voice {audio.voiceId}</span> : null}
          {saved ? (
            <span className={css.savedChip}><CheckIcon /> In library</span>
          ) : null}
          <span className={css.audioCardIndex}>#{index + 1}</span>
        </div>
        <AudioPlayer src={srcOf(audio)} itemKey={`${label}-${audio.id}`} />
        <div className={css.audioCardActions}>
          <a className={css.ghostButton} href={srcOf(audio)} download={`generated-${index + 1}.${audio.mime.split('/')[1]?.replace('mpeg', 'mp3') ?? 'mp3'}`}>
            <DownloadIcon /> Download
          </a>
          {saved ? (
            <button type="button" className={css.ghostButton} onClick={() => props.showToast('This audio is already in the library')}>
              <CheckIcon /> In library
            </button>
          ) : (
            <button
              type="button"
              className={css.ghostButton}
              onClick={() => openSaveDialog([audio], {
                mode: genMode,
                prompt: prompt.trim(),
                ...(voice.trim() !== '' ? { voice: voice.trim() } : {}),
                ...(instructions.trim() !== '' ? { instructions: instructions.trim() } : {}),
                ...(audio.voiceId === undefined ? {} : { voiceId: audio.voiceId }),
                ...(contextModel !== '' ? { model: contextModel } : {}),
                ...(channels.length > 0 ? { channel: channels.find(candidate => candidate.id === (mode === 'voice_design' ? designChannelId : modelOptions.defaultChannelId))?.name ?? channels[0]?.name ?? '' } : {}),
                params: requestOf(contextModel) as unknown as Record<string, unknown>,
              })}
            >
              <StarIcon /> Add to library
            </button>
          )}
        </div>
      </div>
    )
  }

  const modeLabel = useMemo(() => {
    if (mode === 'tts') return tt('mode.tts')
    if (mode === 'music') return tt('mode.music')
    if (mode === 'sfx') return tt('mode.sfx')
    return tt('mode.voiceDesign')
  }, [mode])

  /** History: aggregate by taskId into two entry kinds, "single entry / comparison task card". */
  const historyItems = useMemo((): Array<{
    key: string
    kind: 'single' | 'compare'
    mode: AudioMode
    prompt: string
    createdAt: number
    entry: HistoryEntry
    models: Array<{ model: string; channel?: string; entry: HistoryEntry }>
  }> => {
    const taskCounts = new Map<string, number>()
    for (const entry of entries) {
      const taskId = taskIdOf(entry)
      if (taskId !== '') taskCounts.set(taskId, (taskCounts.get(taskId) ?? 0) + 1)
    }
    const merged: Array<{
      key: string
      kind: 'single' | 'compare'
      mode: AudioMode
      prompt: string
      createdAt: number
      entry: HistoryEntry
      models: Array<{ model: string; channel?: string; entry: HistoryEntry }>
    }> = []
    const byTask = new Map<string, typeof merged[number]>()
    for (const entry of entries) {
      const taskId = taskIdOf(entry)
      if (taskId !== '' && (taskCounts.get(taskId) ?? 0) > 1) {
        const existing = byTask.get(taskId)
        if (existing !== undefined) {
          existing.models.push({ model: entry.model, ...(entry.channel === undefined ? {} : { channel: entry.channel }), entry })
          if (entry.createdAt > existing.createdAt) existing.createdAt = entry.createdAt
          continue
        }
        const item: typeof merged[number] = {
          key: taskId,
          kind: 'compare',
          mode: entry.mode,
          prompt: entry.prompt,
          createdAt: entry.createdAt,
          entry,
          models: [{ model: entry.model, ...(entry.channel === undefined ? {} : { channel: entry.channel }), entry }],
        }
        byTask.set(taskId, item)
        merged.push(item)
        continue
      }
      merged.push({ key: entry.id, kind: 'single', mode: entry.mode, prompt: entry.prompt, createdAt: entry.createdAt, entry, models: [] })
    }
    return merged.sort((left, right) => right.createdAt - left.createdAt)
  }, [entries])

  const needModel = mode !== 'voice_design' && mode !== 'voice_recommend'
  const runningCount = tasks.filter(task => task.status === 'running').length
  /** The results column shows only tasks of the current mode (the history panel is already grouped by mode). */
  const visibleTasks = useMemo(() => tasks.filter(task => task.mode === mode), [tasks, mode])

  return (
    <div className={css.studio}>
      <div className={css.formCol}>
        <div className={css.modeRow}>
          {([['tts', '🎙️'], ['music', '🎵'], ['sfx', '🔊'], ['voice_design', '🎨'], ['voice_recommend', '🎤']] as Array<[StudioMode, string]>).map(([item, icon]) => (
            <button
              key={item}
              type="button"
              className={css.modeButton}
              data-active={mode === item ? 'true' : 'false'}
              onClick={() => setMode(item)}
            >
              <span className={css.modeIcon}>{icon}</span>
              {modeLabelOf(item)}
            </button>
          ))}
        </div>

        <p className={css.formSection}>Input</p>
        <label className={css.label}>
          <span>{mode === 'voice_design' ? 'Voice description' : mode === 'voice_recommend' ? 'Voice requirement' : mode === 'tts' ? 'Text' : 'Prompt'}</span>
          <textarea
            className={css.textarea}
            value={prompt}
            onChange={event => setPrompt(event.target.value)}
            placeholder={mode === 'voice_recommend' ? 'Describe the voice you want, e.g. clear, sweet 17-year-old female voice for a lively heroine, British accent…' : tt('prompt.placeholder')}
          />
        </label>
        {mode !== 'voice_recommend' ? (
          <div className={css.enhanceActionsRow}>
            <button type="button" className={css.ghostButton} disabled={enhancing} onClick={() => void runEnhance()}>
              {enhancing ? 'Enhancing…' : '✨ Enhance prompt'}
            </button>
          </div>
        ) : null}
        {enhancePreview !== null && mode !== 'voice_recommend' ? (
          <div className={css.enhanceCard}>
            <div className={css.enhanceCardHead}>
              <strong>Enhanced result ({modeLabelOf(mode)})</strong>
              <span className={css.enhanceActions}>
                <button type="button" className={css.ghostButton} onClick={() => { setPrompt(enhancePreview); setEnhancePreview(null); props.showToast('Enhanced result applied') }}>Apply</button>
                <button type="button" className={css.ghostButton} disabled={enhancing} onClick={() => void runEnhance()}>Regenerate</button>
                <button type="button" className={css.ghostButton} onClick={() => setEnhancePreview(null)}>Discard</button>
              </span>
            </div>
            <textarea className={css.textarea} value={enhancePreview} readOnly />
          </div>
        ) : null}

        {mode === 'voice_design' ? (
          <>
            <label className={css.label}>
              <span>Vendor / Channel</span>
              <select className={css.input} value={designChannelId} onChange={event => setDesignChannelId(event.target.value)}>
                {channels.length === 0 ? <option value="">(no channel configured yet)</option> : null}
                {channels.map(candidate => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name} ({candidate.preset === 'minimax' ? 'MiniMax' : candidate.preset === 'elevenlabs' ? 'ElevenLabs' : candidate.preset || 'Custom'})
                  </option>
                ))}
              </select>
            </label>
            <p className={css.hint}>MiniMax: /v1/voice_design; ElevenLabs: /v1/text-to-voice/design (preview text 100-1000 characters; shorter text is auto-generated)</p>
            <label className={css.label}>
              <span>Preview text</span>
              <input className={css.input} value={previewText} onChange={event => setPreviewText(event.target.value)} placeholder="Hello, this is a preview of the newly designed voice." />
            </label>
          </>
        ) : mode === 'voice_recommend' ? (
          <>
            <label className={css.label}>
              <span>Vendor / Channel</span>
              <select className={css.input} value={recommendChannelId} onChange={event => setRecommendChannelId(event.target.value)}>
                {channels.map(channel => (
                  <option key={channel.id} value={channel.id}>{channel.name}</option>
                ))}
              </select>
            </label>
            <label className={css.label}>
              <span>Number of recommendations</span>
              <select className={css.input} value={String(recommendTopK)} onChange={event => setRecommendTopK(Number(event.target.value))}>
                <option value="3">3 items</option>
                <option value="5">5 items</option>
                <option value="8">8 items</option>
                <option value="10">10 items</option>
              </select>
            </label>
            <p className={css.hint}>Picked from the requirement description: the candidates are every voice available in the channel (language/accent and similar are naturally constrained by the description); results are recorded under "Recommendation records" on the right</p>
          </>
        ) : null}

        <p className={css.formSection}>Model</p>
        {needModel ? (
          <label className={css.checkbox} title="Select several models and generate with the same parameters one by one to compare results">
            <input type="checkbox" checked={compareMode} onChange={event => setCompareMode(event.target.checked)} />
            <span>Model comparison (same parameters, several models)</span>
          </label>
        ) : null}

        {needModel ? (
          compareMode ? (
            <div className={css.compareBox}>
              <span className={css.label}>Comparison models (2 to 4)</span>
              <div className={css.compareChips}>
                {visibleModels.map(item => (
                  <button
                    key={item}
                    type="button"
                    className={css.compareChip}
                    data-active={compareModels.includes(item) ? 'true' : 'false'}
                    onClick={() => setCompareModels(current => current.includes(item)
                      ? current.filter(candidate => candidate !== item)
                      : current.length < 4 ? [...current, item] : current)}
                  >
                    {item}
                  </button>
                ))}
                {visibleModels.length === 0 ? <p className={css.hint}>No models available for the current mode</p> : null}
              </div>
              <details className={css.advanced}>
                <summary>Per-model parameter overrides (default auto: inherit the same config above)</summary>
                <div className={css.overrideTable}>
                  <div className={css.overrideRow}>
                    <span className={`${css.overrideCell} ${css.overrideCellHead}`} />
                    {compareModels.map(item => <span key={item} className={`${css.overrideCell} ${css.overrideCellHead}`}>{item}</span>)}
                  </div>
                  {overrideRowSpecs(mode).map(row => (
                    <div key={row.key} className={css.overrideRow}>
                      <span className={css.overrideCell} title={`${row.hint ?? ''}${row.presets.length < 3 ? ` (applies to: ${row.presets.map(presetLabel).join('/')})` : ''}`}>
                        {row.label}
                        {row.presets.length < 3 ? <span className={css.overrideOnly}> only {row.presets.map(presetLabel).join('/')}</span> : null}
                      </span>
                      {compareModels.map(item => {
                        const entry = modelOptions.models.find(candidate => candidate.alias === item)
                        const applicable = entry !== undefined && row.presets.includes(entry.preset)
                        if (!applicable) {
                          return <span key={item} className={css.overrideCell}><span className={css.overrideDash}>—</span></span>
                        }
                        const value = overrides[item]?.[row.key] ?? ''
                        return (
                          <span key={item} className={css.overrideCell}>
                            {row.type === 'select' ? (
                              <select className={css.input} value={value} onChange={event => {
                                setOverrides(current => ({
                                  ...current,
                                  [item]: { ...(current[item] ?? {}), [row.key]: event.target.value },
                                }))
                              }}>
                                <option value="">Auto</option>
                                {(fieldOptionsFor(row.key, entry.preset, mode) ?? row.options ?? []).map(option => <option key={option} value={option}>{option}</option>)}
                              </select>
                            ) : (
                              <input
                                className={css.input}
                                type={row.type === 'number' ? 'number' : 'text'}
                                value={value}
                                placeholder={row.placeholder ?? 'Auto'}
                                onChange={event => {
                                  setOverrides(current => ({
                                    ...current,
                                    [item]: { ...(current[item] ?? {}), [row.key]: event.target.value },
                                  }))
                                }}
                              />
                            )}
                          </span>
                        )
                      })}
                    </div>
                  ))}
                </div>
              </details>
            </div>
          ) : (
            <label className={css.label}>
              <span>{tt('model.label')}</span>
              <select className={css.input} value={model} onChange={event => setModel(event.target.value)}>
                {visibleModels.length === 0 ? <option value="">(no models available for the current mode)</option> : null}
                {groupedModels.map(group => (
                  <optgroup key={group.channelId} label={group.channelName}>
                    {group.models.map(item => (
                      <option key={item.alias} value={item.alias}>
                        {/^stable-audio-/i.test(item.alias) ? `${item.alias} · Music/SFX` : item.alias}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          )
        ) : null}

        {effectiveSpecs.some(spec => spec.advanced !== true) ? <p className={css.formSection}>Generation parameters</p> : null}
        <div className={css.formFields}>
          {effectiveSpecs.filter(spec => spec.advanced !== true).map(spec => (
            <div key={spec.key} className={spec.key === 'lyrics' || spec.key === 'toneText' ? css.fieldFull : css.fieldCell}>
              {renderField(spec)}
            </div>
          ))}
        </div>

        {mode === 'tts' && effectiveSpecs.some(spec => spec.advanced === true) ? (
          <details className={css.advanced}>
            <summary>MiniMax advanced parameters</summary>
            {effectiveSpecs.filter(spec => spec.advanced === true).map(spec => renderField(spec))}
          </details>
        ) : null}

        {mode !== 'voice_recommend' ? (
          <label className={css.checkbox} title="Automatically save to the library after generation; you can also enable auto-save for everything in Settings">
            <input type="checkbox" checked={saveToLibrary} onChange={event => setSaveToLibrary(event.target.checked)} />
            <span>Save to the library after generation</span>
          </label>
        ) : null}

        {!connected && (
          <p className={css.hint}>
            {tt('config.missing')}{' '}
            <button type="button" className={css.ghostButton} onClick={() => { void scope.load() }}>
              {tt('config.retry')}
            </button>
          </p>
        )}
        {mode === 'voice_recommend' ? (
          <button
            type="button"
            className={css.generate}
            disabled={!connected || recommending}
            onClick={() => void recommendVoice()}
          >
            {recommending ? 'AI recommending…' : '✨ AI recommend voices'}
          </button>
        ) : (
          <button
            type="button"
            className={css.generate}
            disabled={!connected || (compareMode && needModel ? compareModels.length < 2 : needModel && visibleModels.length === 0)}
            onClick={submit}
          >
            {(compareMode && needModel ? 'Generate comparison' : tt('generate'))}
          </button>
        )}
        {runningCount > 0 ? <p className={css.hint}>Running tasks: {runningCount} (adjust the concurrency cap in Settings → Plugins → AI Audio)</p> : null}
      </div>

      <div className={css.resultCol}>
        {mode === 'voice_recommend' ? (
          <>
            {recommendError !== null ? <p className={css.error}>{recommendError}</p> : null}
            {recommending ? (
              <div className={css.resultEmpty}>
                <span className={css.resultEmptyIcon}>🎤</span>
                <p>Asking the model to pick from the candidate voices… (about 10-45 s; the result is recorded on the right)</p>
              </div>
            ) : null}
            {!recommending && recommendResult !== null ? (
              <div className={css.taskList}>
                <div className={css.taskCard}>
                  <div className={css.taskHead}>
                    <span className={css.resultModeChip}>Voice recommendation</span>
                    <span className={css.taskLabel} title={recommendResult.requirement}>{recommendResult.requirement}</span>
                  </div>
                  <div className={css.historyMeta}>
                    {recommendResult.channel} · candidate pool {recommendResult.candidateCount} voices · {recommendResult.voices.length} recommendations
                  </div>
                  {recommendResult.voices.map((voice, index) => (
                    <div className={css.recVoiceRow} key={`${voice.source}:${voice.voice_id}`}>
                      <span className={css.recRank}>{index + 1}</span>
                      <div className={css.recVoiceBody}>
                        <div className={css.recVoiceHead}>
                          <strong className={css.recVoiceName} title={voice.name}>{voice.name}</strong>
                        </div>
                        {voice.reason === '' ? null : <p className={css.recReason}>{voice.reason}</p>}
                        <div className={css.historyMeta}>
                          ID: {voice.voice_id}{voice.language === undefined ? '' : ` · ${voice.language}`}{voice.locale === undefined ? '' : ` · ${voice.locale}`}{voice.accent === undefined ? '' : ` · ${voice.accent}`}{voice.gender === undefined ? '' : ` · ${voice.gender}`}{voice.age === undefined ? '' : ` · ${voice.age}`}{voice.use_case === undefined ? '' : ` · ${voice.use_case}`}
                        </div>
                        {voice.descriptive === undefined && (voice.labels === undefined || Object.keys(voice.labels).length === 0) ? null : (
                          <div className={css.historyMeta}>
                            {voice.descriptive !== undefined ? `descriptive label: ${voice.descriptive}` : ''}
                            {voice.labels !== undefined ? Object.entries(voice.labels).filter(([key]) => key !== 'description' && key !== 'descriptive').map(([key, value]) => `${key === 'use_case' ? 'use case' : key === 'accent' ? 'accent' : key === 'gender' ? 'gender' : key === 'age' ? 'age' : key}: ${value}`).join(' · ') : ''}
                          </div>
                        )}
                        {voice.description === undefined || voice.description === '' ? null : <p className={css.recDescription}>{voice.description}</p>}
                        {voice.preview_url === undefined || voice.preview_url === '' ? null : <AudioPlayer src={voice.preview_url} compact />}
                      </div>
                      <button type="button" className={css.ghostButton} onClick={() => reuseRecommendVoice(voice.voice_id, recommendResult.channelId)}>
                        Generate with this voice
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            {!recommending && recommendResult === null ? (
              <div className={css.resultEmpty}>
                <span className={css.resultEmptyIcon}>🎤</span>
                <p>Describe the voice you want on the left, then click "✨ AI recommend voices"</p>
                <p className={css.resultEmptyHint}>The model picks the best-matching top-k voices from that channel candidate pool; every recommendation is recorded under "Recommendation records" on the right</p>
                <button
                  type="button"
                  className={css.ghostButton}
                  onClick={() => setPrompt('clear, sweet 17-year-old female voice for a lively heroine, British accent')}
                >
                  Fill in an example requirement
                </button>
              </div>
            ) : null}
          </>
        ) : (
          <>
            {error !== null ? <p className={css.error}>{error}</p> : null}
        {visibleTasks.length === 0 ? (
          <div className={css.resultEmpty}>
            <span className={css.resultEmptyIcon}>🎵</span>
            <p>{tt('result.empty')}</p>
            <p className={css.resultEmptyHint}>Click "Start generating" to create a task; several can run at once; tick "Model comparison" to generate the same parameters with several models</p>
            <button type="button" className={css.ghostButton} onClick={() => {
              const examples: Record<AudioMode, string> = {
                tts: 'Are we happy today? (laughs) Of course we are! Let us go for a walk in the park.',
                music: 'Cinematic orchestral piece with a clear "before/after" transition at 1:00, starting minimalist piano + strings, then full orchestra entrance with timpani and brass at the 1-minute mark.',
                sfx: 'Futuristic UI notification: crisp and short, with a light echo and airiness.',
                voice_design: 'A narrator telling a suspense story: low, magnetic voice, varying pace, building a tense, mysterious atmosphere.',
              }
              setPrompt(examples[mode] ?? '')
            }}>Fill in an example prompt</button>
          </div>
        ) : (
          <div className={css.taskList}>
            {visibleTasks.map(task => {
              const elapsed = task.finishedAt !== undefined
                ? Math.round((task.finishedAt - task.startedAt) / 1000)
                : Math.round((Date.now() - task.startedAt) / 1000)
              const statusText = task.status === 'running'
                ? `Generating ${task.progress.done}/${task.progress.total}${task.progress.current !== '' ? ` · ${task.progress.current}` : ''} · ${elapsed}s`
                : task.status === 'done'
                  ? `Completed · ${task.groups.reduce((sum, group) => sum + group.outputs.length, 0)} file(s) · ${elapsed}s`
                  : task.status === 'cancelled'
                    ? 'Cancelled'
                    : 'Failed'
              return (
                <div className={css.taskCard} key={task.id} data-state={task.status}>
                  <div className={css.taskHead}>
                    <span className={css.resultModeChip}>{task.mode}</span>
                    <span className={css.taskLabel} title={task.prompt}>{task.label}</span>
                    <span className={css.taskStatus} data-state={task.status}>{statusText}</span>
                    {task.status === 'running' ? (
                      <span className={css.taskBar}><i style={{ width: `${task.progress.total > 0 ? Math.round((task.progress.done / task.progress.total) * 100) : 0}%` }} /></span>
                    ) : null}
                    <span className={css.taskActions}>
                      {task.status === 'running' ? (
                        <button type="button" className={css.ghostButton} onClick={() => cancelTask(task.id)}>Cancel</button>
                      ) : null}
                      <button type="button" className={css.ghostButton} onClick={() => removeTask(task.id)}>Remove</button>
                    </span>
                  </div>
                  {task.error !== undefined ? <p className={css.hint} data-error>{task.error}</p> : null}
                  <div className={css.compareBoard}>
                    {task.groups.map(group => (
                      <div className={css.compareGroup} key={group.model} data-state={group.state}>
                        <div className={css.compareGroupHead}>
                          <span className={css.compareModelName}>{group.model}</span>
                          <span className={css.compareState}>
                            {group.state === 'waiting' ? 'Waiting…'
                              : group.state === 'running' ? 'Generating…'
                                : group.state === 'done' ? <><CheckIcon /> Completed</>
                                  : group.state === 'cancelled' ? 'Cancelled'
                                    : 'Failed'}
                          </span>
                        </div>
                        {group.state === 'error' ? <p className={css.hint} data-error>{group.error}</p> : null}
                        {group.outputs.length > 0 ? (
                          <div className={css.audioList}>
                            {group.outputs.map((audio, index) => renderAudioCard(audio, index, group.model, group.model))}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
          </>
        )}
      </div>

      <aside className={css.historyCol}>
        {mode === 'voice_recommend' ? (
          <>
            <div className={css.historyHeader}>
              <strong className={css.historyTitle}>Recommendation records</strong>
            </div>
            {recommendRecords.length === 0 ? (
              <p className={css.historyEmpty}>No recommendation records yet — enter a voice requirement on the left and click "✨ AI recommend voices"; records appear here automatically</p>
            ) : (
              <div className={css.historyList}>
                {recommendRecords.map(record => (
                  <details className={css.historyItem} key={record.id}>
                    <summary className={css.historyCompareSummary}>
                      <span className={css.historyPrompt}>{record.requirement}</span>
                      <span className={css.historyCompareBadge}>{record.channel} · {record.recommendations.length} items</span>
                      <span className={css.historyTime}>{formatClock(record.createdAt)}</span>
                    </summary>
                    <div className={css.historyMeta}>Candidate pool: {record.candidate_count} voices</div>
                    {record.recommendations.map((voice, index) => (
                      <div className={css.recVoiceRow} key={`${record.id}:${voice.voice_id}`}>
                        <span className={css.recRank}>{index + 1}</span>
                        <div className={css.recVoiceBody}>
                          <div className={css.recVoiceHead}>
                            <strong className={css.recVoiceName} title={voice.name}>{voice.name}</strong>
                          </div>
                          {voice.reason === '' ? null : <p className={css.recReason}>{voice.reason}</p>}
                          <div className={css.historyMeta}>ID: {voice.voice_id}{voice.descriptive === undefined ? '' : ` · ${voice.descriptive}`}{voice.accent === undefined ? '' : ` · ${voice.accent}`}{voice.gender === undefined ? '' : ` · ${voice.gender}`}{voice.age === undefined ? '' : ` · ${voice.age}`}</div>
                          {voice.description === undefined || voice.description === '' ? null : <p className={css.recDescription}>{voice.description.length > 120 ? `${voice.description.slice(0, 119)}…` : voice.description}</p>}
                        </div>
                        <button
                          type="button"
                          className={css.ghostButton}
                          onClick={() => reuseRecommendVoice(voice.voice_id, record.channel_id ?? recommendChannelId)}
                        >
                          Generate with this voice
                        </button>
                      </div>
                    ))}
                    <div className={css.historyActions}>
                      <button type="button" className={css.historyIcon} title="Delete this recommendation record" onClick={() => void removeRecommendRecord(record.id)}>✕</button>
                    </div>
                  </details>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
        <div className={css.historyHeader}>
          <strong className={css.historyTitle}>{tt('history.title')}</strong>
          <button type="button" className={css.historyClear} onClick={clear}>Clear</button>
        </div>
        {entries.length === 0 ? <p className={css.historyEmpty}>{tt('history.empty')}</p> : (
          <>
            <div className={css.historyTabs}>
              {(['all', 'tts', 'music', 'sfx', 'voice_design'] as const).map(tab => (
                <button
                  key={tab}
                  type="button"
                  className={css.historyTab}
                  data-active={historyTab === tab ? 'true' : 'false'}
                  onClick={() => setHistoryTab(tab)}
                >
                  {tab === 'all' ? 'All' : modeLabelOf(tab)}
                  <span className={css.historyTabCount}>
                    {tab === 'all' ? entries.length : historyItems.filter(item => item.mode === tab).length}
                  </span>
                </button>
              ))}
            </div>
            <div className={css.historyList}>
              {(historyTab === 'all' ? historyItems : historyItems.filter(item => item.mode === historyTab)).map(item => {
                if (item.kind === 'compare') {
                  return (
                    <details className={css.historyItem} key={item.key} open>
                      <summary className={css.historyCompareSummary}>
                        <span className={css.historyPrompt}>{item.prompt}</span>
                        <span className={css.historyCompareBadge}>Comparison · {item.models.length} models</span>
                        <span className={css.historyTime}>{formatClock(item.createdAt)}</span>
                      </summary>
                      <div className={css.historyMeta}>{modeLabelOf(item.mode)} · {item.models.map(model => model.model).join(' / ')}</div>
                      {item.models.map(model => (
                        <div key={model.entry.id} className={css.historyModelRow}>
                          <div className={css.historyMeta}>
                            <strong>{model.model}</strong>{model.channel !== undefined ? ` · ${model.channel}` : ''}
                          </div>
                          {model.entry.audio.map((audio, index) => (
                            <AudioPlayer key={index} src={audio.url} compact itemKey={`${item.key}-${model.entry.id}-${index}`} />
                          ))}
                          <div className={css.historyActions}>
                            <button type="button" className={css.historyAction} onClick={() => openSaveDialog(audioRefsOfEntry(model.entry), contextOfEntry(model.entry))}>
                              <StarIcon /> In library
                            </button>
                          </div>
                        </div>
                      ))}
                      <div className={css.historyActions}>
                        <button type="button" className={css.historyIcon} title="Restore (backfill config and all models)" onClick={() => restoreFromParams(
                          item.models.length > 0 ? paramsOfEntry(item.models[0]!.entry) : {},
                          item.mode,
                          item.models[0]?.model ?? '',
                          item.models.map(model => model.model),
                          overridesOfCompare(item.models),
                          item.models.map(model => ({ model: model.model, audio: historyAudioToGenerated(model.entry.id, model.entry.audio) })),
                        )}>↺</button>
                        <button type="button" className={css.historyIcon} title="Delete the whole comparison task" onClick={() => void deleteHistoryEntries(item.models.map(model => model.entry.id))}>✕</button>
                      </div>
                    </details>
                  )
                }
                const entry = item.entry
                return (
                  <div className={css.historyItem} key={item.key}>
                    <div className={css.historyPrompt}>{entry.prompt}</div>
                    {entry.mode === 'voice_design' && entry.previewText !== undefined && entry.previewText.trim() !== '' ? (
                      <div className={css.historyMeta} title="Preview text (backfilled into the form when restoring)">Preview text: {entry.previewText}</div>
                    ) : null}
                    <div className={css.historyMeta}>{modeLabelOf(entry.mode)} · {entry.model}{entry.channel ? ` · ${entry.channel}` : ''}</div>
                    <div className={css.historyTime}>{formatClock(entry.createdAt)}</div>
                    {entry.audio.map((audio, index) => (
                      <AudioPlayer key={index} src={audio.url} compact itemKey={`${entry.id}-${index}`} />
                    ))}
                    <div className={css.historyActions}>
                      <button type="button" className={css.historyIcon} title="Restore (backfill config and prompt)" onClick={() => restoreFromParams(
                        paramsOfEntry(entry),
                        entry.mode,
                        entry.model,
                        undefined,
                        undefined,
                        [{ model: entry.model, audio: historyAudioToGenerated(entry.id, entry.audio) }],
                      )}>↺</button>
                      <button type="button" className={css.historyIcon} title="Delete this record" onClick={() => void deleteHistoryEntries([entry.id])}>✕</button>
                      <button type="button" className={css.historyIcon} title="Add to library" onClick={() => openSaveDialog(audioRefsOfEntry(entry), contextOfEntry(entry))}>
                        <StarIcon />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
          </>
        )}
      </aside>

      {saveDialog !== null ? (
        <LibrarySaveDialog
          api={api}
          files={saveDialog.files}
          context={saveDialog.context}
          onClose={() => setSaveDialog(null)}
          onSaved={onDialogSaved}
        />
      ) : null}
    </div>
  )
}
