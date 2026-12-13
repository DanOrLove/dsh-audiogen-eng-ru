/**
 * voice-cast unit tests: character-profile parsing/normalization, hard filtering (gender/age/use_case strict,
 * accent relaxable), save_cast validation (membership/backup filling/reuse warnings) and persisting selections.
 * Run: pnpm test (vitest)
 */
import { test, afterAll } from 'vitest'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {
  parseCharacterProfiles,
  mapGender,
  mapAgeFilter,
  filterCandidatesWithFallback,
  prepareVoiceCast,
  saveVoiceCast,
  writeCastSelections,
  readStoredCastSelections,
  castSelectionsPath,
  type CharacterProfile,
  type CastSelectionInput,
} from '../src/voice-cast.ts'
import type { AudioChannel } from '../src/audio-engine.ts'
import { AudioGenError } from '../src/audio-engine.ts'
import type { VendorVoiceEntry } from '../src/voice-manager.ts'

// CJK labels are written as unicode escapes so this test source stays ASCII. The normalizer
// accepts both English and CJK labels, which real Chinese-language character profiles use.
const zh = {
  male: '\u7537',
  female: '\u5973',
  maleLabel: '\u7537\u6027',
  femaleLabel: '\u5973\u6027',
  unknown: '\u672a\u77e5',
  old: '\u8001\u5e74',
  elderly: '\u82b1\u7532\u8001\u4eba',
  middle: '\u4e2d\u5e74',
  chubbyMan: '\u80a5\u80d6\u7537\u5b50',
  teenGirl: '\u5c11\u5973',
  teen: '\u5c11\u5e74',
  young: '\u9752\u5e74',
  grown: '\u6210\u5e74',
  low: '\u4f4e\u6c89',
  cold: '\u51b7\u6de1',
  separator: '\u3001',
} as const

interface FakeRoute {
  url: string
  method?: string
  body: unknown
}

function installFetch(routes: FakeRoute[]): void {
  ;(globalThis as { fetch: unknown }).fetch = async (url: string | URL, init?: RequestInit) => {
    const target = String(url)
    const method = (init?.method ?? 'GET').toUpperCase()
    const route = routes.find(item => target.includes(item.url) && (item.method ?? 'GET').toUpperCase() === method)
    if (route === undefined) throw new Error(`no mock route for ${method} ${target}`)
    return new Response(JSON.stringify(route.body), { status: 200 })
  }
}

const elevenChannel: AudioChannel = {
  id: 'eleven-1',
  preset: 'elevenlabs',
  name: 'ElevenLabs',
  apiUrl: 'https://example-eleven.local/v1',
  apiKey: 'test-key',
  models: [],
}

const minimaxChannel: AudioChannel = {
  id: 'minimax-1',
  preset: 'minimax',
  name: 'MiniMax',
  apiUrl: 'https://example-minimax.local',
  apiKey: 'test-key',
  models: [],
}

const pool: VendorVoiceEntry[] = [
  {
    provider: 'elevenlabs', voice_id: 'v_low_male', name: 'Low Male', source: 'shared',
    deletable: false, language: 'en', accent: 'british', gender: 'male', age: 'young',
    use_case: 'characters_animation', description: 'low young male voice', preview_url: 'https://x/v1.mp3',
  },
  {
    provider: 'elevenlabs', voice_id: 'v_bright_female', name: 'Bright Female', source: 'shared',
    deletable: false, language: 'en', accent: 'british', gender: 'female', age: 'young',
    use_case: 'characters_animation', description: 'clear sweet young female voice',
  },
  {
    provider: 'elevenlabs', voice_id: 'v_british_female2', name: 'British Female 2', source: 'shared',
    deletable: false, language: 'en', accent: 'british', gender: 'female', age: 'young',
    use_case: 'characters_animation', description: 'British young female backup voice',
  },
  {
    provider: 'elevenlabs', voice_id: 'v_american_female', name: 'American Female', source: 'shared',
    deletable: false, language: 'en', accent: 'american', gender: 'female', age: 'middle_aged',
    use_case: 'characters_animation', description: 'American mature female voice',
  },
  {
    provider: 'elevenlabs', voice_id: 'v_owned_female', name: 'Custom Voice', source: 'owned',
    deletable: true, language: 'en', accent: 'british', gender: 'female', age: 'young',
  },
]

// ------------------------------------------------------------ parsing

test('parseCharacterProfiles accepts arrays/objects/JSON strings/multi-field shapes', () => {
  const fromArray = parseCharacterProfiles([
    { character_name: 'Musheng', gender: 'male', age_stage: 'teen', voice_traits: 'low, cold', appearance: ['teen; high ponytail'] },
  ])
  assert.equal(fromArray[0]!.character_name, 'Musheng')
  assert.equal(fromArray[0]!.character_id, 'char_musheng')
  assert.deepEqual(fromArray[0]!.voice_traits, ['low', 'cold'])

  const fromObject = parseCharacterProfiles({
    character_id: 'char_a', character_name: 'Ayao', gender: 'female', age_stage: ['young'],
  })
  assert.equal(fromObject[0]!.character_id, 'char_a')

  const fromString = parseCharacterProfiles(JSON.stringify([
    { character_name: 'Linglushan', gender: 'male', age_stage: 'middle_aged', dialogue_count: 30 },
  ]))
  assert.equal(fromString[0]!.character_name, 'Linglushan')

  const fromWrapper = parseCharacterProfiles({
    classified_characters: [{ character_name: 'Maid' }],
  })
  assert.equal(fromWrapper[0]!.character_name, 'Maid')
})

test('parseCharacterProfiles normalizes CJK labels and separators', () => {
  const profiles = parseCharacterProfiles([{
    character_name: '\u6155\u58f0',
    gender: zh.maleLabel,
    age_stage: zh.teen,
    voice_traits: `${zh.low}${zh.separator}${zh.cold}`,
  }])
  assert.equal(profiles[0]!.character_id, 'char_u6155_u58f0')
  assert.deepEqual(profiles[0]!.voice_traits, [zh.low, zh.cold])
})

test('parseCharacterProfiles errors on a missing character_name and on invalid JSON', () => {
  assert.throws(() => parseCharacterProfiles([{ gender: 'male' }]), (error: unknown) =>
    error instanceof AudioGenError && error.code === 'cast-character-missing-name')
  assert.throws(() => parseCharacterProfiles('character notes: Musheng, teen ...'), (error: unknown) =>
    error instanceof AudioGenError && error.code === 'cast-characters-parse-failed')
})

test('sample_lines accepts a string (per line) and an object array (text/dialogue + emotion_hint)', () => {
  const profiles = parseCharacterProfiles([{
    character_name: 'Muyao',
    sample_lines: ['First line', 'Second line'],
  }, {
    character_name: 'Peiyun',
    sample_lines: [{ dialogue: 'Dialogue', emotion_hint: 'cold' }, { text: 'Second line' }],
  }])
  assert.equal(profiles[0]!.sample_lines!.length, 2)
  assert.equal(profiles[0]!.sample_lines![0]!.text, 'First line')
  assert.equal(profiles[1]!.sample_lines![0]!.text, 'Dialogue')
  assert.equal(profiles[1]!.sample_lines![0]!.emotion_hint, 'cold')
})

// ------------------------------------------------------------ mapping

test('mapGender normalizes English and CJK labels', () => {
  assert.equal(mapGender(zh.maleLabel), 'male')
  assert.equal(mapGender(zh.female), 'female')
  assert.equal(mapGender('female'), 'female')
  assert.equal(mapGender('MALE'), 'male')
  assert.equal(mapGender(zh.unknown), undefined)
  assert.equal(mapGender(undefined), undefined)
})

test('mapAgeFilter normalizes old/middle-aged/teen/young into ElevenLabs age brackets', () => {
  assert.deepEqual(mapAgeFilter([zh.old]), ['old'])
  assert.deepEqual(mapAgeFilter([zh.elderly]), ['old'])
  assert.deepEqual(mapAgeFilter([zh.middle, zh.chubbyMan]), ['middle_aged'])
  assert.deepEqual(mapAgeFilter([zh.teenGirl]), ['young'])
  assert.deepEqual(mapAgeFilter([zh.young, zh.grown]), ['young'])
  assert.deepEqual(mapAgeFilter([]), [])
})

// ------------------------------------------------------------ filter

test('filterCandidatesWithFallback: gender/age/use_case strict, accent relaxable', () => {
  const strict = filterCandidatesWithFallback(pool, {
    gender: 'male', ages: ['young'], use_case: 'characters_animation', accent: 'british',
  })
  assert.equal(strict.candidates.length, 1)
  assert.equal(strict.candidates[0]!.voice_id, 'v_low_male')
  assert.equal(strict.relaxedAccent, false)

  // Strict accent (american) has no candidates → relax automatically (gender/age/use_case kept; owned has no use_case and is excluded)
  const relaxed = filterCandidatesWithFallback(pool, {
    gender: 'female', ages: ['young'], use_case: 'characters_animation', accent: 'american',
  })
  assert.equal(relaxed.relaxedAccent, true)
  assert.deepEqual(relaxed.candidates.map(voice => voice.voice_id).sort(), ['v_bright_female', 'v_british_female2'])

  // No match → empty + explanation
  const empty = filterCandidatesWithFallback(pool, {
    gender: 'male', ages: ['old'], use_case: 'characters_animation', accent: 'british',
  })
  assert.equal(empty.candidates.length, 0)
  assert.ok(empty.notes.includes('empty'))
})

test('filterCandidatesWithFallback: use_case is a hard filter; missing metadata is excluded', () => {
  const result = filterCandidatesWithFallback(pool, {
    gender: 'female', ages: ['young'], use_case: 'narration', accent: 'british',
  })
  assert.equal(result.candidates.length, 0)
  // Without use_case: every female+young voice is kept (owned included)
  const noUseCase = filterCandidatesWithFallback(pool, { gender: 'female', ages: ['young'] })
  assert.equal(noUseCase.candidates.length, 3)
})

// ------------------------------------------------------------ prepare (mock fetch)

test('prepareVoiceCast: per-character hard filtering + mapped_filters for ElevenLabs', async () => {
  installFetch([
    { url: '/voices', body: { voices: [] } },
    { url: '/shared-voices', body: { voices: pool, has_more: false } },
  ])
  const profiles = parseCharacterProfiles([
    { character_id: 'char_musheng', character_name: 'Musheng', gender: 'male', age_stage: 'teen', dialogue_count: 300 },
    { character_id: 'char_muyao', character_name: 'Muyao', gender: 'female', age_stage: 'young', dialogue_count: 120 },
  ])
  const result = await prepareVoiceCast(elevenChannel, profiles, {
    language: 'en', use_case: 'characters_animation', accent: 'british',
  })
  assert.equal(result.character_count, 2)
  const musheng = result.characters.find(view => view.character.character_id === 'char_musheng')!
  assert.equal(musheng.mapped_filters.gender, 'male')
  assert.deepEqual(musheng.mapped_filters.age, ['young'])
  assert.equal(musheng.character.importance_tier, 'lead')
  assert.ok(musheng.candidate_voices.some(voice => voice.voice_id === 'v_low_male'))
  assert.ok(!musheng.candidate_voices.some(voice => voice.voice_id === 'v_bright_female'))
  const muyao = result.characters.find(view => view.character.character_id === 'char_muyao')!
  assert.equal(muyao.mapped_filters.gender, 'female')
  assert.equal(muyao.character.importance_tier, 'major')
  // Strict candidates = female+young+british+animation → no American/middle-aged/male; owned without use_case is filtered out
  assert.deepEqual(muyao.candidate_voices.map(voice => voice.voice_id).sort(), ['v_bright_female', 'v_british_female2'])
  assert.ok(!muyao.candidate_voices.some(voice => voice.voice_id === 'v_american_female'))
})

test('prepareVoiceCast: MiniMax without gender/age metadata falls back to language+description candidates (note explains)', async () => {
  installFetch([
    {
      url: '/v1/get_voice', method: 'POST',
      body: {
        system_voice: [
          { voice_id: 'Chinese (Mandarin)_Mature_Woman', voice_name: 'Proud Lady', description: ['charming mature young woman'] },
          { voice_id: 'Chinese (Mandarin)_Gentleman', voice_name: 'Gentle Guy', description: ['warm magnetic young man'] },
          { voice_id: 'Japanese_CalmLady', voice_name: 'Japanese Female' },
        ],
        voice_cloning: [],
        base_resp: { status_code: 0 },
      },
    },
  ])
  const profiles = parseCharacterProfiles([
    { character_id: 'char_muyao', character_name: 'Muyao', gender: 'female', age_stage: 'young', language: 'zh' },
  ])
  const result = await prepareVoiceCast(minimaxChannel, profiles, { language: 'zh' })
  assert.equal(result.vendor, 'minimax')
  const view = result.characters[0]!
  assert.equal(view.candidate_count, 2)
  assert.ok(view.candidate_voices.every(voice => voice.language === 'Chinese (Mandarin)'))
  assert.ok(view.mapped_filters.notes.includes('young'))
  assert.ok(view.mapped_filters.notes.includes('MiniMax'))
})

// ------------------------------------------------------------ save_cast (mock fetch + temp DSH_HOME)

const tmpDirs: string[] = []
afterAll(() => Promise.all(tmpDirs.map(dir => rm(dir, { recursive: true, force: true }))))

async function withTempDshHome(run: () => Promise<void>): Promise<void> {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dsh-voice-cast-'))
  tmpDirs.push(dir)
  const previous = process.env.DSH_HOME
  process.env.DSH_HOME = dir
  try {
    await run()
  } finally {
    if (previous === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previous
  }
}

test('saveVoiceCast: membership validation + backup filling + lead reuse warning + persistence', async () => {
  installFetch([
    { url: '/voices', body: { voices: [] } },
    { url: '/shared-voices', body: { voices: pool, has_more: false } },
  ])
  await withTempDshHome(async () => {
    const profiles = parseCharacterProfiles([
      { character_id: 'char_a', character_name: 'Male Lead', gender: 'male', age_stage: 'teen', dialogue_count: 300 },
      { character_id: 'char_b', character_name: 'Female Lead', gender: 'female', age_stage: 'young', dialogue_count: 120 },
      // Deliberately give the second male lead the same primary voice → triggers the lead reuse warning
      { character_id: 'char_c', character_name: 'Second Male Lead', gender: 'male', age_stage: 'teen', dialogue_count: 250 },
    ])
    const selections: CastSelectionInput[] = [
      { character_id: 'char_a', voice_id: 'v_low_male', backup_voice_ids: ['v_bright_female'] },
      // Invented voice_id → the tool falls back to the first candidate and auto-fills backups
      { character_id: 'char_b', voice_id: 'hallucinated_id', reason: 'clear sweet young female voice' },
      { character_id: 'char_c', voice_id: 'v_low_male', reason: 'another male character' },
    ]
    const saved = await saveVoiceCast(elevenChannel, profiles, selections, {
      language: 'en', use_case: 'characters_animation', accent: 'british',
    })
    assert.equal(saved.entries.length, 3)
    const a = saved.entries.find(entry => entry.character_id === 'char_a')!
    assert.equal(a.voice_id, 'v_low_male')
    assert.equal(a.selection_status, 'ok')
    // Only 1 candidate (v_low_male): the invalid backup is dropped and nothing needs filling
    assert.deepEqual(a.backup_voice_ids, [])
    assert.equal(a.importance_tier, 'lead')

    const b = saved.entries.find(entry => entry.character_id === 'char_b')!
    assert.notEqual(b.voice_id, 'hallucinated_id')
    assert.equal(b.voice_id, 'v_bright_female')
    assert.equal(b.selection_status, 'tool_fallback')
    assert.ok(b.issues.some(issue => issue.includes('voice_id_not_in_candidates')))
    assert.ok(b.backup_voice_ids.includes('v_british_female2'))
    assert.equal(b.importance_tier, 'major')

    const c = saved.entries.find(entry => entry.character_id === 'char_c')!
    assert.equal(c.voice_id, 'v_low_male')

    // char_a / char_c are both lead with the same primary voice → reuse warning
    const reuseIssues = saved.issues.filter(issue => issue.issue === 'primary_voice_reused')
    assert.equal(reuseIssues.length, 2)
    assert.deepEqual(reuseIssues.map(issue => issue.character_id).sort(), ['char_a', 'char_c'])
    assert.ok(reuseIssues[0]!.detail.includes('v_low_male'))

    // Persisted records can be read back
    const stored = await readStoredCastSelections('eleven-1')
    assert.equal(stored['char_a']!.voice_id, 'v_low_male')
    assert.equal(stored['char_b']!.selection_status, 'tool_fallback')
    assert.ok(castSelectionsPath().startsWith(process.env.DSH_HOME!))
  })
})

test('writeCastSelections: same character overwrites, channels are isolated', async () => {
  await withTempDshHome(async () => {
    const record = {
      character_id: 'char_a',
      character_name: 'Male Lead',
      voice_id: 'v_low_male',
      voice_name: 'Low Male',
      backup_voice_ids: [] as string[],
      reason: '',
      dialogue_count: 300,
      importance_tier: 'lead',
      selection_status: 'ok' as const,
      issues: [] as string[],
      selected_at: new Date().toISOString(),
    }
    await writeCastSelections(elevenChannel, [record])
    await writeCastSelections(minimaxChannel, [{ ...record, character_id: 'char_a', voice_id: 'Chinese (Mandarin)_A' }])
    const eleven = await readStoredCastSelections('eleven-1')
    const mini = await readStoredCastSelections('minimax-1')
    assert.equal(eleven['char_a']!.voice_id, 'v_low_male')
    assert.equal(mini['char_a']!.voice_id, 'Chinese (Mandarin)_A')
  })
})

test('parseCharacterProfiles: explicit importance_tier wins over dialogue_count', () => {
  const profiles = parseCharacterProfiles([
    { character_id: 'char_x', character_name: 'Narrator', dialogue_count: 10, importance_tier: 'supporting' },
  ])
  const byDialogue = parseCharacterProfiles([{ character_id: 'char_y', character_name: 'Protagonist', dialogue_count: 250 }])
  assert.equal(profiles[0]!.importance_tier, 'supporting')
  // The derivation rule is applied inside prepare/validate; here we only verify the input is preserved
  assert.equal(byDialogue[0]!.dialogue_count, 250)
})
