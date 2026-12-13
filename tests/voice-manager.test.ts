/**
 * voice-manager unit tests: mock globalThis.fetch to cover MiniMax/ElevenLabs
 * voice listing (normalization + filtering) and the delete-protection logic.
 * Run: pnpm test (vitest)
 */
import { test } from 'vitest'
import assert from 'node:assert/strict'
import {
  listVendorVoices,
  listVendorVoicesWithFallback,
  deleteVendorVoice,
  languageFromMiniMaxId,
} from '../src/voice-manager.ts'

const minimaxChannel = {
  id: 'minimax-1',
  preset: 'minimax',
  name: 'MiniMax',
  apiUrl: 'https://example-minimax.local',
  apiKey: 'test-key',
  models: [],
}
const elevenChannel = {
  id: 'eleven-1',
  preset: 'elevenlabs',
  name: 'ElevenLabs',
  apiUrl: 'https://example-eleven.local/v1',
  apiKey: 'test-key',
  models: [],
}

interface FakeRoute {
  url: string
  method?: string
  status?: number
  body: unknown
}

function installFetch(routes: FakeRoute[]): void {
  ;(globalThis as { fetch: unknown }).fetch = async (url: string | URL, init?: RequestInit) => {
    const target = String(url)
    const method = (init?.method ?? 'GET').toUpperCase()
    const route = routes.find(item => target.includes(item.url) && (item.method ?? 'GET').toUpperCase() === method)
    if (route === undefined) throw new Error(`no mock route for ${method} ${target}`)
    if (route.status !== undefined && route.status !== 200) {
      return new Response(JSON.stringify(route.body), { status: route.status })
    }
    return new Response(JSON.stringify(route.body), { status: 200 })
  }
}

test('languageFromMiniMaxId detects the language prefix', () => {
  assert.equal(languageFromMiniMaxId('Chinese (Mandarin)_A'), 'Chinese (Mandarin)')
  assert.equal(languageFromMiniMaxId('Japanese_B'), 'Japanese')
  assert.equal(languageFromMiniMaxId('Arrogant_Miss'), undefined)
})

test('list MiniMax: merges and normalizes system + custom voices', async () => {
  installFetch([
    {
      url: '/v1/get_voice', method: 'POST',
      body: {
        system_voice: [
          { voice_id: 'Chinese (Mandarin)_Reliable_Executive', voice_name: 'Composed Executive', description: ['composed and reliable'] },
        ],
        voice_cloning: [
          { voice_id: 'voice_abc', voice_name: 'Custom Voice', description: ['custom'] },
        ],
        voice_generation: [
          { voice_id: 'voice_gen', voice_name: 'Generated Voice' },
        ],
        base_resp: { status_code: 0 },
      },
    },
  ])
  const result = await listVendorVoices(minimaxChannel)
  assert.equal(result.vendor, 'minimax')
  assert.equal(result.voices.length, 3)
  const system = result.voices.find(entry => entry.voice_id === 'Chinese (Mandarin)_Reliable_Executive')!
  assert.equal(system.source, 'system')
  assert.equal(system.language, 'Chinese (Mandarin)')
  assert.equal(system.deletable, false)
  const custom = result.voices.find(entry => entry.voice_id === 'voice_abc')!
  assert.equal(custom.source, 'custom')
  assert.equal(custom.deletable, true)
  assert.equal(custom.description, 'custom')
})

test('list MiniMax: keyword/language/source filtering', async () => {
  installFetch([
    {
      url: '/v1/get_voice', method: 'POST',
      body: {
        system_voice: [
          { voice_id: 'Japanese_CalmLady', voice_name: 'Calm Lady', description: ['clear and gentle'] },
          { voice_id: 'Japanese_InnocentBoy', voice_name: 'Innocent Boy', description: ['youthful'] },
        ],
        voice_cloning: [],
        base_resp: { status_code: 0 },
      },
    },
  ])
  const byKeyword = await listVendorVoices(minimaxChannel, { keyword: 'youthful' })
  assert.equal(byKeyword.voices.length, 1)
  assert.equal(byKeyword.voices[0]!.voice_id, 'Japanese_InnocentBoy')
  const byLanguage = await listVendorVoices(minimaxChannel, { language: 'jap' })
  assert.equal(byLanguage.voices.length, 2)
  const bySource = await listVendorVoices(minimaxChannel, { source: 'custom' })
  assert.equal(bySource.voices.length, 0)
})

test('list ElevenLabs: owned (labels) + shared merged, owned wins for the same id', async () => {
  installFetch([
    {
      url: '/voices',
      body: {
        voices: [
          {
            voice_id: 'own_1',
            name: 'My Voice',
            labels: { language: 'en', accent: 'british', gender: 'male' },
            description: 'my own voice',
            preview_url: 'https://own.example/a.mp3',
          },
          { voice_id: 'shared_dup', name: 'Owned Version' },
        ],
      },
    },
    {
      url: '/shared-voices',
      body: {
        voices: [
          {
            voice_id: 'shared_1',
            name: 'Nigel',
            language: 'en',
            accent: 'british',
            description: 'community voice',
            preview_url: 'https://shared.example/b.mp3',
          },
          { voice_id: 'shared_dup', name: 'Shared Version' },
        ],
        has_more: false,
      },
    },
  ])
  const result = await listVendorVoices(elevenChannel)
  assert.equal(result.vendor, 'elevenlabs')
  assert.equal(result.voices.length, 3)
  const owned = result.voices.find(entry => entry.voice_id === 'own_1')!
  assert.equal(owned.source, 'owned')
  assert.equal(owned.deletable, true)
  assert.equal(owned.language, 'en')
  assert.equal(owned.gender, 'male')
  assert.ok(owned.preview_url)
  const dup = result.voices.find(entry => entry.voice_id === 'shared_dup')!
  assert.equal(dup.source, 'owned')
  assert.equal(dup.name, 'Owned Version')
  const shared = result.voices.find(entry => entry.voice_id === 'shared_1')!
  assert.equal(shared.source, 'shared')
  assert.equal(shared.deletable, false)
})

test('delete MiniMax: refuses system preset voices', async () => {
  await assert.rejects(
    async () => {
      installFetch([
        {
          url: '/v1/get_voice', method: 'POST',
          body: {
            system_voice: [
              { voice_id: 'Japanese_CalmLady', voice_name: 'Calm Lady', description: [] },
            ],
            voice_cloning: [],
            base_resp: { status_code: 0 },
          },
        },
      ])
      await deleteVendorVoice(minimaxChannel, 'Japanese_CalmLady')
    },
    /read-only|cannot be deleted/,
  )
})

test('delete MiniMax: custom voice succeeds (get_voice check before delete)', async () => {
  const calls: string[] = []
  installFetch([
    {
      url: '/v1/get_voice', method: 'POST',
      body: {
        system_voice: [],
        voice_cloning: [{ voice_id: 'voice_abc', voice_name: 'Custom Voice' }],
        base_resp: { status_code: 0 },
      },
    },
    {
      url: '/v1/delete_voice',
      method: 'POST',
      body: { base_resp: { status_code: 0 } },
    },
  ])
  const result = await deleteVendorVoice(minimaxChannel, 'voice_abc')
  assert.equal(result.deleted, true)
  assert.equal(result.vendor, 'minimax')
})

test('delete ElevenLabs: checks ownership first, refuses shared voices', async () => {
  await assert.rejects(
    async () => {
      installFetch([
        { url: '/voices', body: { voices: [] } },
        { url: '/voices/shared_1', method: 'DELETE', body: {} },
      ])
      await deleteVendorVoice(elevenChannel, 'shared_1')
    },
    /not owned by the account|cannot be deleted/,
  )
})

test('delete ElevenLabs: owned voice deletion succeeds', async () => {
  installFetch([
    { url: '/voices', body: { voices: [{ voice_id: 'own_1' }] } },
    { url: '/voices/own_1', method: 'DELETE', body: { ok: true } },
  ])
  const result = await deleteVendorVoice(elevenChannel, 'own_1')
  assert.equal(result.deleted, true)
  assert.equal(result.vendor, 'elevenlabs')
})

test('list ElevenLabs: official filter parameters are forwarded to the shared-voices query', async () => {
  const urls: string[] = []
  ;(globalThis as { fetch: unknown }).fetch = async (url: string | URL) => {
    const target = String(url)
    urls.push(target)
    if (target.includes('/voices')) return new Response(JSON.stringify({ voices: [] }), { status: 200 })
    if (target.includes('/shared-voices')) return new Response(JSON.stringify({ voices: [], has_more: false }), { status: 200 })
    throw new Error(`unexpected ${target}`)
  }
  await listVendorVoices(elevenChannel, {
    language: 'en',
    serverFilters: {
      search: 'warm', use_case: 'narration', accent: 'british', gender: 'female',
      age: 'adult', locale: 'en-gb', category: 'animation', sort: 'most_used',
      featured: true, free_users_allowed: true, descriptive: true,
    },
  })
  const sharedUrl = urls.find(url => url.includes('/shared-voices'))!
  const query = new URL(sharedUrl).searchParams
  for (const [key, value] of Object.entries({
    language: 'en', search: 'warm', use_case: 'narration', accent: 'british',
    gender: 'female', age: 'adult', locale: 'en-gb', category: 'animation',
    sort: 'most_used', featured: 'true', free_users_allowed: 'true', descriptive: 'true',
  })) {
    assert.equal(query.get(key), value, `query ${key}`)
  }
})

test('official filter fallback: owned voices are also filtered by accent/gender', async () => {
  installFetch([
    {
      url: '/voices',
      body: {
        voices: [
          { voice_id: 'own_1', name: 'British Ow', labels: { accent: 'british', gender: 'male' } },
          { voice_id: 'own_2', name: 'American Ow', labels: { accent: 'american', gender: 'female' } },
        ],
      },
    },
    { url: '/shared-voices', body: { voices: [], has_more: false } },
  ])
  const result = await listVendorVoices(elevenChannel, {
    serverFilters: { accent: 'british', gender: 'male' },
  })
  assert.equal(result.voices.length, 1)
  assert.equal(result.voices[0]!.voice_id, 'own_1')
})

test('list MiniMax: server-side filter parameters are explained in note (local fallback filtering)', async () => {
  installFetch([
    {
      url: '/v1/get_voice',
      method: 'POST',
      body: {
        system_voice: [{ voice_id: 'Japanese_CalmLady', voice_name: 'Calm Lady' }],
        voice_cloning: [],
        base_resp: { status_code: 0 },
      },
    },
  ])
  const result = await listVendorVoices(minimaxChannel, { serverFilters: { use_case: 'narration' } })
  assert.ok(result.note?.includes('use_case'))
})

test('list sorting: deletable voices (custom/owned) come before read-only ones', async () => {
  installFetch([
    {
      url: '/v1/get_voice',
      method: 'POST',
      body: {
        system_voice: [
          { voice_id: 'male-qn-qingse', voice_name: 'Green Youth' },
          { voice_id: 'female-shaonv', voice_name: 'Young Girl' },
        ],
        voice_cloning: [{ voice_id: 'voice_muyao', voice_name: 'Muyao Custom' }],
        base_resp: { status_code: 0 },
      },
    },
  ])
  const result = await listVendorVoices(minimaxChannel)
  assert.equal(result.voices[0]!.voice_id, 'voice_muyao')
  assert.equal(result.voices[0]!.deletable, true)
  assert.equal(result.voices[1]!.deletable, false)
})

test('list limit applies and marks truncated', async () => {
  installFetch([
    {
      url: '/v1/get_voice',
      method: 'POST',
      body: {
        system_voice: [
          { voice_id: 's1', voice_name: 'One' },
          { voice_id: 's2', voice_name: 'Two' },
          { voice_id: 's3', voice_name: 'Three' },
        ],
        voice_cloning: [],
        base_resp: { status_code: 0 },
      },
    },
  ])
  const result = await listVendorVoices(minimaxChannel, { limit: 2 })
  assert.equal(result.voices.length, 2)
  assert.equal(result.truncated, true)
})

test('ElevenLabs gateway 404: the error message points to the official URL', async () => {
  installFetch([
    {
      url: '/voices',
      status: 404,
      body: { error: { message: 'Invalid URL (GET /v1/voices)' } },
    },
    {
      url: '/shared-voices',
      status: 404,
      body: { error: { message: 'Invalid URL (GET /v1/shared-voices)' } },
    },
  ])
  await assert.rejects(
    async () => { await listVendorVoices(elevenChannel) },
    /api\.elevenlabs\.io/,
  )
})

test('language filtering: ISO values match MiniMax language prefix labels (zh→Chinese/Mandarin)', async () => {
  installFetch([
    {
      url: '/v1/get_voice',
      method: 'POST',
      body: {
        system_voice: [
          { voice_id: 'Chinese (Mandarin)_Reliable_Executive', voice_name: 'Composed Executive' },
          { voice_id: 'Japanese_CalmLady', voice_name: 'Calm Lady' },
        ],
        voice_cloning: [],
        base_resp: { status_code: 0 },
      },
    },
  ])
  const zh = await listVendorVoices(minimaxChannel, { language: 'zh' })
  assert.equal(zh.voices.length, 1)
  assert.equal(zh.voices[0]!.voice_id, 'Chinese (Mandarin)_Reliable_Executive')
  const ja = await listVendorVoices(minimaxChannel, { language: 'ja' })
  assert.equal(ja.voices.length, 1)
  assert.equal(ja.voices[0]!.voice_id, 'Japanese_CalmLady')
})

test('unsupported channels report a clear error', async () => {
  await assert.rejects(
    () => listVendorVoices({ ...minimaxChannel, preset: 'stability', apiUrl: 'https://stability.example' }),
    /only MiniMax and ElevenLabs/,
  )
})

test('listVendorVoicesWithFallback: falls back to the channel model catalog when the gateway has no voice-library endpoints', async () => {
  installFetch([
    { url: '/voices', status: 404, body: { error: { message: 'Invalid URL (GET /v1/voices)' } } },
    { url: '/shared-voices', status: 404, body: { error: { message: 'Invalid URL (GET /v1/shared-voices)' } } },
  ])
  const gatewayChannel = {
    ...elevenChannel,
    name: 'ElevenLabs (gateway)',
    models: [
      { alias: 'Rachel', id: 'Rachel' },
      { alias: 'Adam', id: 'Adam' },
    ],
  }
  const result = await listVendorVoicesWithFallback(gatewayChannel)
  assert.equal(result.vendor, 'elevenlabs')
  assert.equal(result.voices.length, 2)
  assert.ok(result.voices.every(voice => voice.source === 'configured' && voice.deletable === false))
  assert.ok(result.note !== undefined && result.note.includes('Fell back'))
  // Filtering/keyword still works locally (by name only)
  const filtered = await listVendorVoicesWithFallback(gatewayChannel, { keyword: 'Rachel' })
  assert.equal(filtered.voices.length, 1)
})

test('list ElevenLabs: labels/descriptive detail labels are kept verbatim', async () => {
  installFetch([
    {
      url: '/voices',
      body: { voices: [] },
    },
    {
      url: '/shared-voices',
      body: {
        voices: [
          {
            voice_id: 'abc123',
            name: 'Gideon',
            category: 'animation',
            labels: {
              accent: 'british', gender: 'male', age: 'middle_aged',
              use_case: 'characters_animation', descriptive: 'serious',
              custom_label: 'extra-tag',
            },
            description: 'A dramatic Northern character voice with grit.',
            preview_url: 'https://x/p.mp3',
          },
        ],
        has_more: false,
      },
    },
  ])
  const result = await listVendorVoices(elevenChannel)
  const voice = result.voices[0]!
  assert.equal(voice.descriptive, 'serious')
  assert.equal(voice.labels?.custom_label, 'extra-tag')
  assert.equal(voice.labels?.accent, 'british')
  assert.equal(voice.category, 'animation')
  // keyword matches labels (custom labels are searchable too)
  const byTag = await listVendorVoices(elevenChannel, { keyword: 'extra-tag' })
  assert.equal(byTag.voices.length, 1)
})
