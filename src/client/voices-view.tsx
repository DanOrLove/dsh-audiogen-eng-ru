/**
 * Voices view: vendor voice management (browse/filter + delete + reuse).
 *
 * Lists TTS voices of a channel through the host voice-manager:
 * MiniMax (system presets + custom designed/cloned) and ElevenLabs
 * (owned + shared library, with the official /v1/shared-voices server-side
 * filters). Owned/custom voices can be deleted (confirmed); official,
 * shared and system voices are read-only. "Generate with this voice" backfills the
 * studio form and switches to TTS.
 */

import { useEffect, useMemo, useState } from 'react'
import type { AudiogenApi } from './api.ts'
import type { AudiogenScope } from './settings-scope.ts'
import type { VoiceEntry } from '../protocol.ts'
import { AudioPlayer } from './audio-player.tsx'
import { MicIcon, SearchIcon, TrashIcon, CheckIcon } from './icons.tsx'
import css from './voices.module.css'

export interface VoicesReusePayload {
  mode: 'tts'
  voiceId: string
  model?: string
}

const SOURCE_LABELS: Record<VoiceEntry['source'], string> = {
  system: 'Official preset',
  custom: 'Custom design',
  owned: 'Account-owned',
  shared: 'Community shared',
  configured: 'Channel model',
}

/** Language dropdown: ISO 639-1 values; the backend matches both vendor vocabularies (ElevenLabs ISO / MiniMax prefix). */
const LANGUAGE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'All' },
  { value: 'zh', label: 'Chinese (Mandarin / Cantonese)' },
  { value: 'en', label: 'English' },
  { value: 'ja', label: 'Japanese' },
  { value: 'ko', label: 'Korean' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'ru', label: 'Russian' },
  { value: 'it', label: 'Italian' },
  { value: 'pt', label: 'Portuguese' },
  { value: 'ar', label: 'Arabic' },
  { value: 'hi', label: 'Hindi' },
]

function useConfig(scope: AudiogenScope) {
  const [value, setValue] = useState(scope.getSnapshot().value)
  useEffect(() => scope.subscribe(() => { setValue(scope.getSnapshot().value) }), [scope])
  return value
}

export function VoicesView(props: {
  api: AudiogenApi
  scope: AudiogenScope
  showToast: (text: string) => void
  onReuseVoice: (payload: VoicesReusePayload) => void
}): React.JSX.Element {
  const { api, scope, showToast, onReuseVoice } = props
  const cfg = useConfig(scope)
  const channels = cfg?.channels ?? []
  const channelOptions = useMemo(
    () => channels.filter(channel => channel.apiUrl.trim() !== ''),
    [channels],
  )
  const [channelId, setChannelId] = useState('')
  useEffect(() => {
    if (channelId === '' || !channels.some(channel => channel.id === channelId)) {
      const fallback = channels.find(channel => channel.id === cfg?.defaultChannelId) ?? channels[0]
      setChannelId(fallback?.id ?? '')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channels, cfg?.defaultChannelId])

  // Basic filters
  const [language, setLanguage] = useState('')
  const [keyword, setKeyword] = useState('')
  const [source, setSource] = useState('')
  // ElevenLabs official shared-library filters (advanced)
  const [search, setSearch] = useState('')
  const [useCase, setUseCase] = useState('')
  const [accent, setAccent] = useState('')
  const [gender, setGender] = useState('')
  const [age, setAge] = useState('')
  const [locale, setLocale] = useState('')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('')
  const [featured, setFeatured] = useState(false)
  const [freeUsersAllowed, setFreeUsersAllowed] = useState(false)

  const [voices, setVoices] = useState<VoiceEntry[]>([])
  const [truncated, setTruncated] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  /** Current filter payload (used to query the voice list). */
  const currentFilterPayload = (): Record<string, unknown> => ({
    channel: channelId,
    ...(language.trim() === '' ? {} : { language: language.trim() }),
    ...(keyword.trim() === '' ? {} : { keyword: keyword.trim() }),
    ...(source === '' ? {} : { source }),
    ...(search.trim() === '' ? {} : { search: search.trim() }),
    ...(useCase.trim() === '' ? {} : { use_case: useCase.trim() }),
    ...(accent.trim() === '' ? {} : { accent: accent.trim() }),
    ...(gender.trim() === '' ? {} : { gender: gender.trim() }),
    ...(age.trim() === '' ? {} : { age: age.trim() }),
    ...(locale.trim() === '' ? {} : { locale: locale.trim() }),
    ...(category.trim() === '' ? {} : { category: category.trim() }),
    ...(sort === '' ? {} : { sort }),
    ...(featured ? { featured: true } : {}),
    ...(freeUsersAllowed ? { free_users_allowed: true } : {}),
  })

  const load = async (): Promise<void> => {
    const channel = channels.find(item => item.id === channelId)
    if (channel === undefined) return
    setLoading(true)
    setError(null)
    setNote(null)
    try {
      const response = await api.voiceList({
        ...currentFilterPayload(),
        limit: 500,
      })
      if (response.ok) {
        setVoices(response.voices ?? [])
        setTruncated(response.truncated === true)
        setNote(response.note ?? null)
      } else {
        setVoices([])
        setError(response.message ?? 'Failed to fetch the voice list')
      }
    } catch (err) {
      setVoices([])
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  // Auto-query on first mount and on channel switch
  useEffect(() => {
    if (channelId === '') return
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelId])

  const remove = async (voice: VoiceEntry): Promise<void> => {
    if (deletingId !== null) return
    if (!window.confirm(`Delete voice "${voice.name}" (${voice.voice_id})?\nThis cannot be undone.`)) return
    setDeletingId(voice.voice_id)
    try {
      const response = await api.voiceDelete({ channel: channelId, voice_id: voice.voice_id, confirm: true })
      if (response.ok) {
        showToast(`Deleted voice ${voice.name}`)
      } else {
        showToast(response.message ?? 'Delete failed')
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err))
    } finally {
      setDeletingId(null)
      void load()
    }
  }

  const reuse = (voice: VoiceEntry): void => {
    const channel = channels.find(item => item.id === channelId)
    const ttsModel = channel?.models.find(model => model.category === 'tts' || /tts|speech|voice|t2a/i.test(model.alias))
    onReuseVoice({
      mode: 'tts',
      voiceId: voice.voice_id,
      ...(ttsModel === undefined || ttsModel.alias === '' ? {} : { model: ttsModel.alias }),
    })
  }

  return (
    <div className={css.view}>
      <div className={css.toolbar}>
        <label className={css.field}>
          <span className={css.fieldLabel}>Vendor / Channel</span>
          <select className={css.select} value={channelId} onChange={event => setChannelId(event.target.value)}>
            {channelOptions.map(channel => (
              <option key={channel.id} value={channel.id}>{channel.name}</option>
            ))}
          </select>
        </label>
        <label className={css.field}>
          <span className={css.fieldLabel}>Language</span>
          <select className={css.select} value={language} onChange={event => setLanguage(event.target.value)}>
            {LANGUAGE_OPTIONS.map(option => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <label className={css.field}>
          <span className={css.fieldLabel}>Keyword</span>
          <input className={css.input} value={keyword} onChange={event => setKeyword(event.target.value)} placeholder="Name/description/accent…" />
        </label>
        <label className={css.field}>
          <span className={css.fieldLabel}>Source</span>
          <select className={css.select} value={source} onChange={event => setSource(event.target.value)}>
            <option value="">All</option>
            <option value="system">Official preset</option>
            <option value="custom">Custom design</option>
            <option value="owned">Account-owned</option>
            <option value="shared">Community shared</option>
          </select>
        </label>
        <button type="button" className={css.primaryBtn} onClick={() => void load()} disabled={loading}>
          <SearchIcon /> {loading ? 'Searching…' : 'Search voices'}
        </button>
      </div>

      <p className={css.stateNote}>
        To recommend voices from a requirement description (prompt), use the "🎤 Voice recommendation" mode on the left of the Studio page; here you only browse/filter/delete voices.
      </p>

      <details className={css.advanced}>
        <summary className={css.advancedSummary}>Official shared-library filters (ElevenLabs /v1/shared-voices; ignored by other channels)</summary>
        <div className={css.advancedGrid}>
          <label className={css.field}><span className={css.fieldLabel}>Search (search)</span><input className={css.input} value={search} onChange={event => setSearch(event.target.value)} /></label>
          <label className={css.field}><span className={css.fieldLabel}>Use case (use_case)</span><input className={css.input} value={useCase} onChange={event => setUseCase(event.target.value)} placeholder="characters_animation / narration…" /></label>
          <label className={css.field}><span className={css.fieldLabel}>Accent (accent)</span><input className={css.input} value={accent} onChange={event => setAccent(event.target.value)} placeholder="british / american…" /></label>
          <label className={css.field}><span className={css.fieldLabel}>Gender (gender)</span><input className={css.input} value={gender} onChange={event => setGender(event.target.value)} placeholder="male / female" /></label>
          <label className={css.field}><span className={css.fieldLabel}>Age (age)</span><input className={css.input} value={age} onChange={event => setAge(event.target.value)} placeholder="adult / young…" /></label>
          <label className={css.field}><span className={css.fieldLabel}>Locale (locale)</span><input className={css.input} value={locale} onChange={event => setLocale(event.target.value)} placeholder="en-us / en-gb…" /></label>
          <label className={css.field}><span className={css.fieldLabel}>Category (category)</span><input className={css.input} value={category} onChange={event => setCategory(event.target.value)} placeholder="animation…" /></label>
          <label className={css.field}>
            <span className={css.fieldLabel}>Sort (sort)</span>
            <select className={css.select} value={sort} onChange={event => setSort(event.target.value)}>
              <option value="">Default</option>
              <option value="most_used">most_used</option>
              <option value="random">random</option>
              <option value="oldest">oldest</option>
              <option value="newest">newest</option>
            </select>
          </label>
          <label className={css.checkRow}><input type="checkbox" checked={featured} onChange={event => setFeatured(event.target.checked)} /> Featured only (featured)</label>
          <label className={css.checkRow}><input type="checkbox" checked={freeUsersAllowed} onChange={event => setFreeUsersAllowed(event.target.checked)} /> Free users only</label>
        </div>
      </details>

      <div className={css.stateLine}>
        {loading ? <span className={css.stateNote}>Fetching the voice list…</span> : null}
        {!loading && error !== null ? <span className={css.stateNote} data-error>⚠ {error}</span> : null}
        {!loading && note !== null ? <span className={css.stateNote}>{note}</span> : null}
        {!loading && truncated ? <span className={css.stateNote}>Truncated: showing the first {voices.length} only; narrow the range with filters</span> : null}
        {!loading && error === null ? <span className={css.count}>{voices.length} voices</span> : null}
      </div>

      <div className={css.list}>
        {voices.map(voice => (
          <div className={css.card} key={`${voice.source}:${voice.voice_id}`}>
            <div className={css.cardHead}>
              <span className={css.voiceName} title={voice.name}>{voice.name}</span>
              <span
                className={css.badge}
                data-source={voice.source}
                title={voice.deletable ? 'Deletable (custom voice)' : 'Read-only (official/shared voices cannot be deleted)'}
              >
                {SOURCE_LABELS[voice.source]}{voice.deletable ? '' : ' · read-only'}
              </span>
            </div>
            <div className={css.meta}>
              <span className={css.voiceId} title={voice.voice_id}>ID: {voice.voice_id}</span>
              {voice.language === undefined ? null : <span>{voice.language}</span>}
              {voice.accent === undefined ? null : <span>{voice.accent}</span>}
              {voice.gender === undefined ? null : <span>{voice.gender}</span>}
              {voice.age === undefined ? null : <span>{voice.age}</span>}
              {voice.use_case === undefined ? null : <span>{voice.use_case}</span>}
            </div>
            {voice.description === undefined || voice.description === '' ? null : (
              <p className={css.description}>{voice.description}</p>
            )}
            {voice.preview_url === undefined || voice.preview_url === '' ? null : (
              <div className={css.preview}><AudioPlayer src={voice.preview_url} compact /></div>
            )}
            <div className={css.actions}>
              <button type="button" className={css.useBtn} onClick={() => reuse(voice)}>
                <MicIcon /> Generate with this voice
              </button>
              {voice.deletable ? (
                <button
                  type="button"
                  className={css.deleteBtn}
                  disabled={deletingId !== null}
                  onClick={() => void remove(voice)}
                >
                  <TrashIcon /> {deletingId === voice.voice_id ? 'Deleting…' : 'Delete'}
                </button>
              ) : null}
            </div>
          </div>
        ))}
        {!loading && error === null && voices.length === 0 ? (
          <div className={css.empty}>
            <CheckIcon /> No matching voices — adjust the filters, or this channel does not support the voice-library API (some gateways do not map /v1/voices).
          </div>
        ) : null}
      </div>
    </div>
  )
}
