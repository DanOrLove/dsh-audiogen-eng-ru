/**
 * Character voice casting: the pipeline "character profiles → candidate voices → primary + backup voices"
 * lives in the plugin, equivalent to the MiniMax/ElevenLabs casting logic in the standalone audio studio.
 *
 * Division of labor (important):
 *  - This module only does deterministic work: profile normalization, hard filtering (gender/age/use_case strict,
 *    accent relaxable), vote validation (voice_id must belong to the character's candidate pool, backups filled in,
 *    no duplicate lead/major primary voices) and persisting the selections.
 *  - The reasoning "who to pick" and the global trade-off is done by the agent (the current DeepSeek Harness model):
 *    after action=cast returns each character's candidate list, the agent casts globally in-context and hands the
 *    result to action=save_cast for validation and persistence. That both prevents hallucination (tool validation)
 *    and keeps the whole-cast global view (agent reasoning).
 *
 * Relationship to audio_studio_standalone:
 *  - input structure = tts/tools/build_character_adapter_input.py character profiles (same main fields)
 *  - hard filtering  = elevenlabs/voice-selection/tools/elevenlabs_voice_selection.py
 *                      _map_gender / _map_age_filter / _filter_candidates_with_fallback
 *  - validation      = _validate_voice_selection_plan (membership + backup filling + reuse checks)
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import type { AudioChannel } from './audio-engine.ts'
import { AudioGenError } from './audio-engine.ts'
import { listVendorVoicesWithFallback, type VendorVoiceEntry } from './voice-manager.ts'

// ---------------------------------------------------------------- types

/** Input character profile (lenient: English or CJK labels accepted, fields optional). */
export interface CharacterProfile {
  character_id: string
  character_name: string
  /** Raw gender text (male/female, or CJK labels), normalized by mapGender. */
  gender?: string
  /** Raw age-stage text (teen/young/middle-aged/old…, or CJK labels), normalized by mapAgeFilter. */
  age_stage?: string[]
  /** explicit | appearance_inferred | unknown — decides the trust priority of the age fields. */
  age_stage_source?: string
  voice_traits?: string[]
  personality_traits?: string[]
  appearance?: string[]
  /** Sample lines (the source of voice_design preview_text); at most 3 are kept. */
  sample_lines?: Array<{ text: string; emotion_hint?: string }>
  dialogue_count?: number
  /** lead | major | supporting; derived from dialogue_count when absent (≥200 lead, ≥50 major). */
  importance_tier?: string
  language?: string
  use_case?: string
}

/** Character view handed to the agent (slim: only casting fields, typed to match the tool output schema). */
export interface CastCharacterSlim {
  character_id: string
  character_name: string
  gender?: string
  age_stage?: string[]
  age_stage_source?: string
  voice_traits?: string[]
  personality_traits?: string[]
  appearance?: string[]
  sample_lines?: Array<{ text: string; emotion_hint?: string }>
  dialogue_count: number
  importance_tier: string
  language?: string
  use_case?: string
}

/** Per-character candidate view for the agent (slim, including the mapped filters). */
export interface CastCharacterView {
  character: CastCharacterSlim
  mapped_filters: {
    gender?: string
    age?: string[]
    fallback_age?: string[]
    accent?: string
    use_case?: string
    language?: string
    notes: string
  }
  candidate_count: number
  candidate_voices: SlimVoice[]
  note?: string
}

/** Slim view of a candidate voice (images/long descriptions compressed to keep the model context readable). */
export interface SlimVoice {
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
  /** Full labels returned by the vendor (ElevenLabs labels kept verbatim). */
  labels?: Record<string, string>
  /** ElevenLabs descriptive labels (e.g. serious / calm / whispery). */
  descriptive?: string
  description?: string
  preview_url?: string
}

/** action=save_cast input: the agent casting result (voice_id / backup_voice_ids / reason). */
export interface CastSelectionInput {
  character_id: string
  character_name?: string
  voice_id: string
  backup_voice_ids?: string[]
  reason?: string
}

/** A selection record after validation and persistence. */
export interface CastSelectionRecord {
  character_id: string
  character_name: string
  voice_id: string
  voice_name: string
  backup_voice_ids: string[]
  reason: string
  dialogue_count: number
  importance_tier: string
  /** ok | fixed (backups auto-filled/corrected) | tool_fallback (invalid primary voice, tool fell back). */
  selection_status: string
  issues: string[]
  selected_at: string
}

export interface CastIssue {
  character_id: string
  character_name: string
  issue: string
  detail: string
}

// ------------------------------------------------------------- constants

const MAX_CANDIDATES_PER_CHARACTER = 60
const MAX_SAMPLE_LINES = 3
const MAX_DESCRIPTION_CHARS = 400
const BACKUP_LIMIT = 2

const LEAD_DIALOGUE_COUNT = 200
const MAJOR_DIALOGUE_COUNT = 50

/** Trait splitting: same as the standalone TRAIT_SPLIT_RE. */
const TRAIT_SPLIT_RE = /[;\uFF1B\u3001,\uFF0C/|]+/

// ------------------------------------------------------------- primitive

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asString(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number') return String(value)
  return ''
}

function asStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(item => asString(item)).filter(item => item !== '')
  }
  const text = asString(value)
  return text === '' ? [] : [text]
}

function splitTraits(value: unknown): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of asStringList(value)) {
    for (const part of raw.split(TRAIT_SPLIT_RE)) {
      const item = part.trim()
      if (item !== '' && !seen.has(item)) {
        seen.add(item)
        out.push(item)
      }
    }
  }
  return out
}

function asNumber(value: unknown): number | undefined {
  const text = asString(value)
  if (text === '') return undefined
  const parsed = Number(text)
  return Number.isFinite(parsed) ? parsed : undefined
}

/** Derive a stable character_id from the character name (auto-filled when absent, matching the upstream char_u<hex> style). */
function slugifyCharacterId(characterName: string, fallback: string): string {
  let slug = ''
  for (const char of characterName.toLowerCase()) {
    if (/[a-z0-9]/.test(char)) slug += char
    else if (char === '-' || char === '_') slug += '_'
    else if (char.trim() !== '') slug += `${slug.endsWith('_') || slug === '' ? '' : '_'}u${char.codePointAt(0)!.toString(16)}`
  }
  const parts = slug.split('_').filter(part => part !== '')
  slug = parts.join('_') || fallback
  return `char_${slug}`
}

function importanceTier(dialogueCount: number, explicit?: string): string {
  if (explicit === 'lead' || explicit === 'major' || explicit === 'supporting') return explicit
  if (dialogueCount >= LEAD_DIALOGUE_COUNT) return 'lead'
  if (dialogueCount >= MAJOR_DIALOGUE_COUNT) return 'major'
  return 'supporting'
}

// ---------------------------------------------------------------- profile

/** Accepts a JSON array / a single object / {characters: [...]} / a JSON string → character profiles. */
export function parseCharacterProfiles(input: unknown): CharacterProfile[] {
  let value = input
  if (typeof value === 'string') {
    const text = value.trim()
    if (text === '') {
      throw new AudioGenError(
        'characters must not be empty: pass character-profile JSON (an array or a single object) or a JSON string',
        'cast-characters-empty',
      )
    }
    try {
      value = JSON.parse(text)
    } catch {
      throw new AudioGenError(
        'characters could not be parsed as JSON: first shape the character info like '
        + '[{"character_id": "char_xxx", "character_name": "name", "gender": "female", '
        + '"age_stage": "young", "voice_traits": ["clear"], "personality_traits": ["lively"], '
        + '"appearance": ["..."], "dialogue_count": 12}] and call again',
        'cast-characters-parse-failed',
      )
    }
  }

  let list: unknown[]
  if (Array.isArray(value)) {
    list = value
  } else if (isRecord(value)) {
    const inner = value.characters ?? value.classified_characters
    if (Array.isArray(inner)) list = inner
    else list = [value]
  } else {
    throw new AudioGenError(
      'characters must be a JSON array, a single object, or a JSON string',
      'cast-characters-invalid',
    )
  }

  const profiles: CharacterProfile[] = []
  const missingNames: string[] = []
  list.forEach((item, index) => {
    if (!isRecord(item)) {
      missingNames.push(`characters[${index}] is not an object`)
      return
    }
    const characterName = asString(item.character_name) || asString(item.name)
    if (characterName === '') {
      missingNames.push(`characters[${index}] is missing character_name`)
      return
    }
    const characterId = asString(item.character_id) || slugifyCharacterId(characterName, `r${index}`)
    const rawLines = Array.isArray(item.sample_lines)
      ? item.sample_lines
      : typeof item.sample_lines === 'string'
        ? (item.sample_lines as string).split(/\n+/).map(line => ({ text: line.trim(), emotion_hint: '' }))
        : []
    const sampleLines = rawLines
      .filter(entry => typeof entry === 'string' || isRecord(entry))
      .filter(entry => {
        const text = typeof entry === 'string' ? entry.trim() : (asString(entry.text) || asString(entry.dialogue))
        return text !== ''
      })
      .slice(0, MAX_SAMPLE_LINES)
      .map(entry => {
        const text = typeof entry === 'string' ? entry.trim() : (asString(entry.text) || asString(entry.dialogue))
        const emotion = typeof entry === 'string' ? '' : (asString(entry.emotion_hint) || asString(entry.emotion))
        return { text, ...(emotion === '' ? {} : { emotion_hint: emotion }) }
      })
    profiles.push({
      character_id: characterId,
      character_name: characterName,
      gender: asString(item.gender) || undefined,
      age_stage: asStringList(item.age_stage ?? item.age),
      ...(asString(item.age_stage_source) === '' ? {} : { age_stage_source: asString(item.age_stage_source) }),
      voice_traits: splitTraits(item.voice_traits),
      personality_traits: splitTraits(item.personality_traits),
      appearance: asStringList(item.appearance),
      sample_lines: sampleLines,
      dialogue_count: asNumber(item.dialogue_count),
      importance_tier: asString(item.importance_tier) || asString(item.tier) || undefined,
      ...(asString(item.language) === '' ? {} : { language: asString(item.language) }),
      ...(asString(item.use_case) === '' ? {} : { use_case: asString(item.use_case) }),
    })
  })

  if (missingNames.length > 0) {
    throw new AudioGenError(
      `characters data is incomplete: ${missingNames.slice(0, 5).join('; ')} (provide character_name for every character)`,
      'cast-character-missing-name',
    )
  }
  if (profiles.length === 0) {
    throw new AudioGenError('characters is empty: pass at least one character profile', 'cast-characters-empty')
  }
  return profiles
}

// ------------------------------------------------------------- mapping

/** Gender normalization: female → female; male → male (CJK labels are also accepted, written as escapes); otherwise undefined (no filtering). */
export function mapGender(text: string | undefined): string | undefined {
  const value = (text ?? '').toLowerCase()
  if (value === '') return undefined
  // Note the order: 'female' contains the substring 'male', so check female first.
  if (value.includes('\u5973') || value.includes('female')) return 'female'
  if (value.includes('\u7537') || value.includes('male')) return 'male'
  return undefined
}

/** Age-band normalization: old/elderly → old; middle-aged → middle_aged; teen/young → young (CJK labels also accepted, written as escapes). */
export function mapAgeFilter(ageStages: string[] | undefined): string[] {
  const text = (ageStages ?? []).join(' ')
  if (text.trim() === '') return []
  if (text.includes('\u8001')) return ['old']
  if (text.includes('\u4e2d\u5e74') || text.includes('middle')) return ['middle_aged']
  if (text.includes('\u5c11\u5e74') || text.includes('\u5c11\u5973') || text.includes('\u5c11\u7537')
    || text.includes('\u513f\u7ae5') || text.includes('\u5e7c\u5e74') || text.includes('teen')
    || text.includes('child') || text.includes('young')) return ['young']
  if (text.includes('\u9752\u5e74') || text.includes('\u5e74\u8f7b') || text.includes('\u6210\u5e74')
    || text.includes('youth') || text.includes('adult')) return ['young']
  return []
}

// ------------------------------------------------------------- filter

/** Hard filtering of the candidate pool for one character (gender/age/use_case strict, accent relaxable). */
export function filterCandidatesWithFallback(
  pool: VendorVoiceEntry[],
  options: {
    gender?: string
    ages?: string[]
    accent?: string
    use_case?: string
    language?: string
  },
): { candidates: VendorVoiceEntry[]; relaxedAccent: boolean; notes: string } {
  const gender = options.gender
  const ages = options.ages ?? []
  const accent = options.accent
  const useCase = options.use_case
  const language = options.language

  const matches = (voice: VendorVoiceEntry, checkAccent: boolean): boolean => {
    if (gender !== undefined && (voice.gender ?? '').toLowerCase() !== gender.toLowerCase()) return false
    if (ages.length > 0 && !ages.includes((voice.age ?? '').toLowerCase())) return false
    if (language !== undefined && !languageMatchesEntry(voice, language)) return false
    if (useCase !== undefined && useCase !== '' && (voice.use_case ?? '').toLowerCase() !== useCase.toLowerCase()) return false
    if (checkAccent && accent !== undefined && accent !== '' && (voice.accent ?? '').toLowerCase() !== accent.toLowerCase()) return false
    return true
  }

  const strict = pool.filter(voice => matches(voice, true))
  const applied: string[] = []
  if (gender !== undefined) applied.push(`gender=${gender}`)
  if (ages.length > 0) applied.push(`age=${ages.join('/')}`)
  if (useCase !== undefined && useCase !== '') applied.push(`use_case=${useCase}`)
  if (accent !== undefined && accent !== '') applied.push('accent')
  if (language !== undefined && language !== '') applied.push(`language=${language}`)
  const appliedText = applied.join('+') === '' ? 'none' : applied.join('+')
  if (strict.length > 0) {
    return { candidates: strict, relaxedAccent: false, notes: `candidate_filter=${appliedText}` }
  }
  const relaxed = pool.filter(voice => matches(voice, false))
  if (relaxed.length > 0) {
    return { candidates: relaxed, relaxedAccent: true, notes: `candidate_filter=${appliedText}; accent relaxed` }
  }
  return { candidates: [], relaxedAccent: false, notes: 'candidate_filter=empty; no candidates after strict filtering (relax use_case or switch channel)' }
}

function languageMatchesEntry(voice: VendorVoiceEntry, needle: string): boolean {
  const haystack = [voice.language ?? '', voice.locale ?? '', voice.name ?? ''].join(' ').toLowerCase()
  const value = needle.trim().toLowerCase()
  if (value === '') return true
  if (haystack.includes(value)) return true
  const aliases: Record<string, string[]> = {
    zh: ['zh', 'chinese', 'mandarin', 'cantonese'],
    en: ['en', 'english'],
    ja: ['ja', 'japanese'],
    ko: ['ko', 'korean'],
    es: ['es', 'spanish'],
    fr: ['fr', 'french'],
    de: ['de', 'german'],
    ru: ['ru', 'russian'],
    it: ['it', 'italian'],
    pt: ['pt', 'portuguese'],
    ar: ['ar', 'arabic'],
    hi: ['hi', 'hindi'],
  }
  for (const alias of aliases[value] ?? []) {
    if (haystack.includes(alias)) return true
  }
  return false
}

function toSlimVoice(voice: VendorVoiceEntry): SlimVoice {
  const trimmed = voice.description !== undefined && voice.description.length > MAX_DESCRIPTION_CHARS
    ? `${voice.description.slice(0, MAX_DESCRIPTION_CHARS - 1)}…`
    : voice.description
  return {
    voice_id: voice.voice_id,
    name: voice.name,
    source: voice.source,
    deletable: voice.deletable,
    ...(voice.language === undefined ? {} : { language: voice.language }),
    ...(voice.locale === undefined ? {} : { locale: voice.locale }),
    ...(voice.accent === undefined ? {} : { accent: voice.accent }),
    ...(voice.gender === undefined ? {} : { gender: voice.gender }),
    ...(voice.age === undefined ? {} : { age: voice.age }),
    ...(voice.use_case === undefined ? {} : { use_case: voice.use_case }),
    ...(voice.category === undefined ? {} : { category: voice.category }),
    ...(voice.labels === undefined ? {} : { labels: voice.labels }),
    ...(voice.descriptive === undefined ? {} : { descriptive: voice.descriptive }),
    ...(trimmed === undefined ? {} : { description: trimmed }),
    ...(voice.preview_url === undefined ? {} : { preview_url: voice.preview_url }),
  }
}

// ------------------------------------------------------------ fetch pool

export interface VoiceCastOptions {
  /** Character language (ISO or a MiniMax prefix); the ElevenLabs candidate pool is filtered locally by it. */
  language?: string
  /** Hard-filter use case (e.g. ElevenLabs characters_animation); pass '' for no restriction. */
  use_case?: string
  /** accent is a preference: automatically relaxed when the strict pool is empty, never part of hard filtering. */
  accent?: string
}

async function fetchPool(channel: AudioChannel, options: VoiceCastOptions): Promise<{
  vendor: string
  pool: VendorVoiceEntry[]
  note?: string
}> {
  if (channel.apiUrl.trim() === '') throw new AudioGenError('Channel has no API URL configured', 'audio-api-not-configured')
  if (channel.apiKey.trim() === '') throw new AudioGenError('Channel has no API key configured', 'audio-api-not-configured')
  const useCase = options.use_case !== undefined && options.use_case !== '' ? options.use_case : undefined
  const result = await listVendorVoicesWithFallback(channel, {
    limit: 500,
    ...(options.language !== undefined && options.language !== '' ? { language: options.language } : {}),
    // accent is not pre-filtered: it is handled per character locally (strict → relaxed) so the relaxable pool is kept.
    ...(useCase === undefined ? {} : { serverFilters: { use_case: useCase } }),
  })
  return { vendor: result.vendor, pool: result.voices, ...(result.note === undefined ? {} : { note: result.note }) }
}

// ---------------------------------------------------------------- prepare

/** action=cast: character profiles → each character's hard-filtered candidate list (no casting, no LLM call). */
export async function prepareVoiceCast(
  channel: AudioChannel,
  profiles: CharacterProfile[],
  options: VoiceCastOptions = {},
): Promise<{
  vendor: string
  channel: string
  pool_size: number
  use_case_filter: string
  accent_preference: string
  character_count: number
  characters: CastCharacterView[]
  note?: string
}> {
  const { vendor, pool, note } = await fetchPool(channel, options)
  // MiniMax voices carry no gender/age/use_case metadata (system voice_ids only have a language prefix),
  // so they cannot be hard-filtered by metadata; ElevenLabs excludes strictly by metadata (same as standalone).
  // The gateway fallback pool (source=configured) likewise has no metadata: filtering is skipped entirely.
  const fallbackPool = pool.some(entry => entry.source === 'configured')
  const hasMetadata = vendor !== 'minimax' && !fallbackPool
  const views: CastCharacterView[] = []
  for (const profile of profiles) {
    const gender = hasMetadata ? mapGender(profile.gender) : undefined
    const ages = hasMetadata ? mapAgeFilter(profile.age_stage) : []
    const language = hasMetadata ? (profile.language ?? options.language) : undefined
    const useCase = hasMetadata ? (profile.use_case ?? options.use_case) : undefined
    const accent = hasMetadata ? options.accent : undefined
    const dialogueCount = profile.dialogue_count ?? 0
    const tier = importanceTier(dialogueCount, profile.importance_tier)

    const filtered = filterCandidatesWithFallback(pool, {
      ...(gender === undefined ? {} : { gender }),
      ...(ages.length > 0 ? { ages } : {}),
      ...(accent === undefined || accent === '' ? {} : { accent }),
      ...(useCase === undefined || useCase === '' ? {} : { use_case: useCase }),
      ...(language === undefined || language === '' ? {} : { language }),
    })
    const candidates = filtered.candidates.slice(0, MAX_CANDIDATES_PER_CHARACTER)

    const mapped: CastCharacterView['mapped_filters'] = {
      ...(gender === undefined ? {} : { gender }),
      ...(ages.length > 0 ? { age: ages } : {}),
      ...(accent === undefined || accent === '' ? {} : { accent }),
      ...(useCase === undefined || useCase === '' ? {} : { use_case: useCase }),
      ...(language === undefined || language === '' ? {} : { language }),
      notes: `age_stage=${(profile.age_stage ?? []).join('/') || 'unknown'}; ${filtered.notes}${vendor === 'minimax' ? '; MiniMax voices have no gender/age/use_case metadata, so filtering is effectively by language and name/description' : ''}`,
    }

    const slim: CastCharacterSlim = {
      character_id: profile.character_id,
      character_name: profile.character_name,
      dialogue_count: dialogueCount,
      importance_tier: tier,
    }
    if (profile.gender !== undefined) slim.gender = profile.gender
    if ((profile.age_stage ?? []).length > 0) slim.age_stage = profile.age_stage
    if (profile.age_stage_source !== undefined) slim.age_stage_source = profile.age_stage_source
    if ((profile.voice_traits ?? []).length > 0) slim.voice_traits = profile.voice_traits
    if ((profile.personality_traits ?? []).length > 0) slim.personality_traits = profile.personality_traits
    if ((profile.appearance ?? []).length > 0) slim.appearance = profile.appearance
    if ((profile.sample_lines ?? []).length > 0) slim.sample_lines = profile.sample_lines
    if (profile.language !== undefined) slim.language = profile.language
    if (profile.use_case !== undefined) slim.use_case = profile.use_case

    views.push({
      character: slim,
      mapped_filters: mapped,
      candidate_count: candidates.length,
      candidate_voices: candidates.map(toSlimVoice),
      ...(filtered.candidates.length > candidates.length
        ? { note: `candidates truncated: ${filtered.candidates.length} → ${candidates.length}` }
        : {}),
    })
  }
  return {
    vendor,
    channel: channel.name,
    pool_size: pool.length,
    use_case_filter: options.use_case ?? '',
    accent_preference: options.accent ?? '',
    character_count: profiles.length,
    characters: views,
    ...(note === undefined ? {} : { note }),
  }
}

// ---------------------------------------------------------------- save

/** action=save_cast: agent casting result → validate + fill in + persist (selection records). */
export async function saveVoiceCast(
  channel: AudioChannel,
  profiles: CharacterProfile[],
  selectionInputs: CastSelectionInput[],
  options: VoiceCastOptions = {},
): Promise<{
  vendor: string
  channel: string
  store_path: string
  count: number
  entries: CastSelectionRecord[]
  issues: CastIssue[]
}> {
  const prepared = await prepareVoiceCast(channel, profiles, options)
  const viewsByCharacter = new Map(prepared.characters.map(view => [String(view.character.character_id), view]))
  const inputByCharacter = new Map<string, CastSelectionInput>()
  for (const input of selectionInputs) {
    if (input === null || typeof input !== 'object') continue
    const characterId = asString(input.character_id)
    if (characterId !== '') inputByCharacter.set(characterId, input)
  }

  const entries: CastSelectionRecord[] = []
  const issues: CastIssue[] = []
  const sawReuse = new Map<string, Array<{ character_id: string; character_name: string; tier: string }>>()

  for (const view of prepared.characters) {
    const characterId = String(view.character.character_id ?? '')
    const characterName = String(view.character.character_name ?? characterId)
    const candidates = view.candidate_voices
    const input = inputByCharacter.get(characterId)
    const dialogueCount = asNumber(view.character.dialogue_count) ?? 0
    const tier = String(view.character.importance_tier ?? importanceTier(dialogueCount))

    let primary = asString(input?.voice_id ?? '')
    let status = 'ok'
    const recordIssues: string[] = []
    if (primary === '' || !candidates.some(voice => voice.voice_id === primary)) {
      const fallback = candidates[0]?.voice_id ?? ''
      if (fallback !== '') {
        recordIssues.push('voice_id_not_in_candidates; fallback=first_candidate')
        primary = fallback
        status = 'tool_fallback'
      }
    }

    const requiredBackupCount = Math.min(BACKUP_LIMIT, Math.max(candidates.length - 1, 0))
    const backups: string[] = []
    const rawBackups = Array.isArray(input?.backup_voice_ids) ? input.backup_voice_ids : []
    for (const raw of rawBackups) {
      const id = asString(raw)
      if (id === '' || id === primary || backups.includes(id)) continue
      if (!candidates.some(voice => voice.voice_id === id)) continue
      backups.push(id)
      if (backups.length >= requiredBackupCount) break
    }
    if (backups.length < requiredBackupCount) {
      for (const voice of candidates) {
        if (backups.length >= requiredBackupCount) break
        if (voice.voice_id === primary || backups.includes(voice.voice_id)) continue
        backups.push(voice.voice_id)
      }
      if (status === 'ok') status = 'fixed'
      recordIssues.push('backup_voice_ids_auto_filled')
    }

    const primaryVoice = candidates.find(voice => voice.voice_id === primary)
    const reason = asString(input?.reason ?? '')
    const record: CastSelectionRecord = {
      character_id: characterId,
      character_name: asString(input?.character_name) || characterName,
      voice_id: primary,
      voice_name: primaryVoice?.name ?? '',
      backup_voice_ids: backups,
      reason: reason === ''
        ? (status === 'tool_fallback' ? 'tool fallback: selected from filtered candidates' : '')
        : reason,
      dialogue_count: dialogueCount,
      importance_tier: tier,
      selection_status: status,
      issues: recordIssues,
      selected_at: new Date().toISOString(),
    }
    entries.push(record)
    sawReuse.set(primary, [...(sawReuse.get(primary) ?? []), { character_id: characterId, character_name: characterName, tier }])
  }

  // Lead/major primary-voice reuse check: record a warning only; the agent fixes it in the next round.
  for (const [voiceId, users] of sawReuse) {
    const important = users.filter(user => user.tier === 'lead' || user.tier === 'major')
    if (important.length > 1) {
      for (const user of important) {
        issues.push({
          character_id: user.character_id,
          character_name: user.character_name,
          issue: 'primary_voice_reused',
          detail: `Primary voice ${voiceId} is reused by ${important.map(item => item.character_name).join(', ')}; lead/major characters should use different primary voices`,
        })
      }
    }
  }

  const storePath = await writeCastSelections(channel, entries)
  return { vendor: prepared.vendor, channel: channel.name, store_path: storePath, count: entries.length, entries, issues }
}

// ------------------------------------------------------------ store

export function castSelectionsPath(): string {
  return path.join(process.env.DSH_HOME ?? path.join(os.homedir(), '.dsh'), 'dsh-audiogen', 'cast-selections.json')
}

interface CastSelectionsStore {
  version: number
  updatedAt: string
  channels: Record<string, {
    provider: string
    name: string
    updatedAt: string
    entries: Record<string, CastSelectionRecord>
  }>
}

async function loadCastSelections(): Promise<CastSelectionsStore> {
  try {
    const text = await readFile(castSelectionsPath(), 'utf-8')
    const payload = JSON.parse(text)
    if (typeof payload === 'object' && payload !== null && typeof (payload as Record<string, unknown>).channels === 'object') {
      return payload as CastSelectionsStore
    }
  } catch {
    // Rebuild when the file is missing or corrupt.
  }
  return { version: 1, updatedAt: new Date().toISOString(), channels: {} }
}

/** Merge selection records per channel (same character_id overwrites) and write them back to the local JSON. */
export async function writeCastSelections(
  channel: AudioChannel,
  records: CastSelectionRecord[],
): Promise<string> {
  const store = await loadCastSelections()
  const bucket = store.channels[channel.id] ?? { provider: channel.preset || 'custom', name: channel.name, updatedAt: '', entries: {} }
  for (const record of records) {
    bucket.entries[record.character_id] = record
  }
  bucket.updatedAt = new Date().toISOString()
  store.channels[channel.id] = bucket
  store.updatedAt = new Date().toISOString()
  const file = castSelectionsPath()
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, JSON.stringify(store, null, 2) + '\n', 'utf-8')
  return file
}

/** Read the selection records already stored for a channel (character_id → record). */
export async function readStoredCastSelections(channelId: string): Promise<Record<string, CastSelectionRecord>> {
  const store = await loadCastSelections()
  return store.channels[channelId]?.entries ?? {}
}
