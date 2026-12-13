/**
 * voice-recommend unit tests: the pure functions (prompt building, lenient JSON parsing,
 * voice_id anti-hallucination validation) and the main recommendation flow (with a fake LLM runtime).
 * Run: pnpm test (vitest)
 */
import { test } from 'vitest'
import assert from 'node:assert/strict'
import {
  parseVoiceRecommendations,
  buildRecommendMessages,
  stripFences,
  recommendVoices,
} from '../src/voice-recommend.ts'
import type { VendorVoiceEntry } from '../src/voice-manager.ts'

const candidates: VendorVoiceEntry[] = [
  {
    provider: 'elevenlabs', voice_id: '50lF5fQMqcxbDQOW6qOs', name: 'Sarcastic Nigel', source: 'shared',
    deletable: false, language: 'en', accent: 'british', gender: 'male', age: 'adult',
    use_case: 'characters_animation', description: 'Cynical about everything', preview_url: 'https://x/p.mp3',
  },
  {
    provider: 'elevenlabs', voice_id: 'aBC12', name: 'Bright Alice', source: 'owned',
    deletable: true, language: 'en', accent: 'american', gender: 'female', age: 'young',
    description: 'Sweet and bright teen voice',
  },
  {
    provider: 'minimax', voice_id: 'Chinese (Mandarin)_Mature_Woman', name: 'Composed Executive', source: 'system',
    deletable: false, language: 'Chinese (Mandarin)', description: 'Mature woman, executive',
  },
]

test('stripFences strips code fences', () => {
  assert.equal(stripFences('```json\n{"a":1}\n```'), '{"a":1}')
  assert.equal(stripFences('{"a":1}'), '{"a":1}')
  assert.equal(stripFences(''), '')
})

test('parseVoiceRecommendations validates that voice_id belongs to the candidate pool and returns a reason', () => {
  const content = JSON.stringify({
    recommendations: [
      { voice_id: 'aBC12', reason: 'clear young female voice, fits' },
      { voice_id: '50lF5fQMqcxbDQOW6qOs', reason: 'British accent with a sarcastic edge' },
    ],
  })
  const result = parseVoiceRecommendations(content, candidates, 5)
  assert.equal(result.length, 2)
  assert.equal(result[0]!.voice_id, 'aBC12')
  assert.equal(result[0]!.reason, 'clear young female voice, fits')
  assert.equal(result[0]!.deletable, true)
})

test('parseVoiceRecommendations drops invented ids (anti-hallucination)', () => {
  const content = JSON.stringify({
    recommendations: [
      { voice_id: 'aBC12', reason: 'ok' },
      { voice_id: 'HALLUCINATED_ID', reason: 'invented' },
    ],
  })
  const result = parseVoiceRecommendations(content, candidates, 5)
  assert.equal(result.length, 1)
  assert.equal(result[0]!.voice_id, 'aBC12')
})

test('parseVoiceRecommendations respects top_k and deduplicates', () => {
  const content = JSON.stringify({
    recommendations: [
      { voice_id: 'aBC12', reason: 'a' },
      { voice_id: 'aBC12', reason: 'duplicate' },
      { voice_id: '50lF5fQMqcxbDQOW6qOs', reason: 'c' },
    ],
  })
  const result = parseVoiceRecommendations(content, candidates, 1)
  assert.equal(result.length, 1)
  assert.equal(result[0]!.voice_id, 'aBC12')
})

test('parseVoiceRecommendations tolerates fences and surrounding noise', () => {
  const content = 'Sure, here are the recommendations:\n```json\n{"recommendations":[{"voice_id":"50lF5fQMqcxbDQOW6qOs","reason":"British"}]}\n```'
  const result = parseVoiceRecommendations(content, candidates, 5)
  assert.equal(result.length, 1)
  assert.equal(result[0]!.voice_id, '50lF5fQMqcxbDQOW6qOs')
})

test('parseVoiceRecommendations matches by voice_name (the model returns names instead of ids)', () => {
  const content = JSON.stringify({
    recommendations: [
      { voice_name: 'Bright Alice', reason: 'clear young female voice' },
      { voice_name: 'Sarcastic Nigel', reason: 'British sarcasm' },
    ],
  })
  const result = parseVoiceRecommendations(content, candidates, 5)
  assert.equal(result.length, 2)
  assert.equal(result[0]!.voice_id, 'aBC12')
  assert.equal(result[1]!.voice_id, '50lF5fQMqcxbDQOW6qOs')
})

test('parseVoiceRecommendations plain-text fallback: the model only outputs a list of voice names', () => {
  const content = 'I think the best fit is Bright Alice, then Sarcastic Nigel.'
  const result = parseVoiceRecommendations(content, candidates, 5)
  assert.equal(result.length, 2)
  assert.equal(result[0]!.voice_id, 'aBC12')
  assert.equal(result[1]!.voice_id, '50lF5fQMqcxbDQOW6qOs')
})

test('parseVoiceRecommendations also parses top-level object/array shapes', () => {
  const objectForm = JSON.stringify({ voice_id: 'aBC12', reason: 'young female voice' })
  assert.equal(parseVoiceRecommendations(objectForm, candidates, 5)[0]!.voice_id, 'aBC12')
  const arrayForm = JSON.stringify([{ voice_id: 'aBC12' }, { voice_id: '50lF5fQMqcxbDQOW6qOs' }])
  assert.equal(parseVoiceRecommendations(arrayForm, candidates, 5).length, 2)
})

test('parseVoiceRecommendations returns empty for garbage input', () => {
  assert.deepEqual(parseVoiceRecommendations('not json at all and no candidate names', candidates, 5), [])
  assert.deepEqual(parseVoiceRecommendations('{"recommendations": "xx"}', candidates, 5), [])
})

test('buildRecommendMessages truncates candidates to MAX_CANDIDATES_IN_PROMPT and notes it', () => {
  const many: VendorVoiceEntry[] = Array.from({ length: 90 }, (_, index) => ({
    provider: 'minimax',
    voice_id: `voice_${index}`,
    name: `Voice ${index}`,
    source: 'system' as const,
    deletable: false,
    description: 'x'.repeat(500),
  }))
  const messages = buildRecommendMessages('clear young female voice', many, 5)
  assert.ok(messages.system.includes('voice_id'))
  assert.ok(messages.user.includes('90 candidates in total'))
  assert.ok(messages.user.includes('only the first 80'))
  // long description truncated with …
  assert.ok(messages.user.includes('…'))
})

test('recommendVoices returns validated recommendations with a fake LLM runtime', async () => {
  const stream = async function* () {
    yield { type: 'text-delta', text: '{"recommendations":[{"voice_id":"aBC12","reason":"young female voice"}]}' }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
  const deps = {
    settings: {
      describe: () => [{ ns: 'agent-default-model', value: { provider: 'test', model: 'test-model' } }],
    },
    llm: () => ({ stream }),
  }
  const result = await recommendVoices(deps, 'clear, sweet young female voice', candidates, 5)
  assert.equal(result.length, 1)
  assert.equal(result[0]!.voice_id, 'aBC12')
  assert.equal(result[0]!.reason, 'young female voice')
})

test('recommendVoices errors when the model returns invented ids (anti-hallucination fallback)', async () => {
  const stream = async function* () {
    yield { type: 'block-end', block: { type: 'text', text: '{"recommendations":[{"voice_id":"fake","reason":"x"}]}' } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
  const deps = {
    settings: {
      describe: () => [{ ns: 'agent-default-model', value: { provider: 'test', model: 'test-model' } }],
    },
    llm: () => ({ stream }),
  }
  await assert.rejects(
    () => recommendVoices(deps, 'clear young female voice', candidates, 5),
    (error: Error) => error.message.includes('did not match the candidate pool'),
  )
})

test('recommendVoices errors immediately for an empty requirement or empty candidates', async () => {
  await assert.rejects(() => recommendVoices({ settings: { describe: () => [] }, llm: undefined }, '   ', candidates, 5))
  await assert.rejects(
    () => recommendVoices({ settings: { describe: () => [] }, llm: undefined }, 'clear', [], 5),
    (error: Error) => error.message.includes('candidate voice pool is empty'),
  )
})

// ------------------------------------------------ recommendation record storage (temp DSH_HOME)

test('AI recommendation records: append / list (newest first) / delete / cap', async () => {
  const { mkdtemp, rm } = await import('node:fs/promises')
  const os = await import('node:os')
  const path = await import('node:path')
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dsh-rec-'))
  const previous = process.env.DSH_HOME
  process.env.DSH_HOME = dir
  const mod = await import('../src/voice-recommend.ts')
  try {
    const base = { channel: 'MiniMax', channel_id: 'minimax-1', vendor: 'minimax', requirement: 'clear young female voice', candidate_count: 373, top_k: 5 }
    await mod.appendVoiceRecommendRecord({ ...base, requirement: 'first recommendation' })
    await mod.appendVoiceRecommendRecord({ ...base, requirement: 'second recommendation', recommendations: [{ voice_id: 'v1', name: 'Voice One', source: 'system', deletable: false, reason: 'reason' }] })

    let entries = await mod.listVoiceRecommendRecords()
    assert.equal(entries.length, 2)
    // New records are inserted first
    assert.equal(entries[0]!.requirement, 'second recommendation')
    assert.equal(entries[0]!.recommendations[0]!.voice_id, 'v1')
    assert.equal(entries[0]!.channel_id, 'minimax-1')

    await mod.removeVoiceRecommendRecord(entries[1]!.id)
    entries = await mod.listVoiceRecommendRecords()
    assert.equal(entries.length, 1)
    assert.equal(entries[0]!.requirement, 'second recommendation')

    // Deleting an unknown id is idempotent
    await mod.removeVoiceRecommendRecord('no-such-id')
    assert.equal((await mod.listVoiceRecommendRecords()).length, 1)
  } finally {
    if (previous === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previous
    await rm(dir, { recursive: true, force: true })
  }
})
