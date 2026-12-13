# dsh-audiogen — project summary

A DSH (DeepSeek Harness) web plugin that adds AI audio generation to the GUI: multi-vendor
text-to-speech, music, sound effects and voice design, available from a sidebar panel and from
the Agent through tools.

- **Fork of** [shimingming520/dsh-audiogen](https://github.com/shimingming520/dsh-audiogen) 0.4.26,
  Apache-2.0 with the original copyright and NOTICE retained.
- **Repo**: `https://github.com/DanOrLove/dsh-audiogen-eng-ru` (not published on npm; installed
  from GitHub or a local build).
- **Fork changes**: `zh-CN` interface dictionary and Chinese docs removed; Russian (`ru`) interface
  dictionary added; English is the canonical key source; documentation is `README.md` (English)
  and `README.ru.md` (Russian).

## What it does

- **Four modes**: `tts`, `music`, `sfx`, `voice_design`.
- **Channels**: independent vendor/API endpoints. Built-in presets are MiniMax, ElevenLabs and
  Stability AI; anything else (OpenAI-compatible TTS gates, generic audio POST endpoints) is added
  as a custom provider.
- **Per-channel catalogs**: model/voice aliases, capability categories (`tts` / `music` / `sfx`),
  one-click discovery from the vendor (`discoverAudioModels`), and per-model advanced fields.
- **Compare mode**: the same prompt across 2–4 models with per-model overrides, results grouped.
- **Prompt enhancement**: rewrites a rough prompt into a generation-ready description using the
  DSH LLM model selected in Settings → Models (falls back to the Agent default model; no extra key).
- **History and resource library**: generated audio and its parameters are persisted locally, and
  library entries keep full provenance (channel, model, voice id, prompt, params snapshot) so they
  can be reused without regenerating.
- **Voice management**: browse/filter vendor voice libraries, let the LLM pick top-k voices for a
  natural-language requirement (validated against the pool), delete account-owned voices, and cast
  voices per character with deterministic hard filters plus a saved cast plan.
- **Agent tools**: `generate_audio`, `search_audio_library`, `manage_audio_voices`; plus bundled
  session skills under `skills/`.

## Structure (DSH bundle plugin)

```text
dsh-audiogen/
├── package.json            # dsh.bundle + dsh.client declarations, scripts
├── cordis.patch.yml        # plugin row
├── lib/                    # prebuilt host + client bundles (committed)
├── src/
│   ├── index.ts            # host plugin: settings schema, mounts, tool registration
│   ├── protocol.ts         # shared types and /api/dsh-audiogen route constants
│   ├── audio-engine.ts     # multi-vendor generation engine + vendor error handling
│   ├── audio-presets.ts    # built-in provider catalog (MiniMax, ElevenLabs, Stability)
│   ├── audio-models.ts     # host-side model/voice discovery per vendor
│   ├── audio-scheduler.ts  # global FIFO budget for concurrent upstream calls
│   ├── audio-store.ts      # audio files, history and resource library persistence
│   ├── routes.ts           # /api/dsh-audiogen/* (settings, generate, voices, library, history)
│   ├── prompt-enhance.ts   # LLM prompt rewriting (agent default model)
│   ├── voice-manager.ts    # vendor voice listing / filtering / deletion
│   ├── voice-recommend.ts  # LLM voice recommendation + recommendation history
│   ├── voice-cast.ts       # deterministic casting filters, validation, cast-plan storage
│   ├── agent-audio-tools.ts# generate_audio / search_audio_library / manage_audio_voices
│   └── client/             # browser half
│       ├── index.ts        # registers locale (en, ru), settings card, sidebar entry, panel
│       ├── locale/en.ts    # canonical English dictionary
│       ├── locale/ru.ts    # Russian dictionary (mirrors the English keys)
│       ├── AudioGenPanel.tsx   # panel shell: Studio / Library / Voices tabs
│       ├── studio-view.tsx     # generation form, results, compare mode, history
│       ├── library-view.tsx    # resource library browsing, search, tags, provenance
│       ├── voices-view.tsx     # vendor voice management and recommendation UI
│       ├── SettingsCard.tsx    # Settings → Plugins → AI Audio (channels, flags)
│       └── …                   # api, controller, settings-scope, field-specs, player, styles
├── skills/                 # session skills: design / tts / music / sfx / voice-cast / voice-management
├── docs/images/            # screenshots used by the READMEs
└── tests/                  # vitest specs (voice cast, voice manager, recommendations, output format)
```

## Runtime layout

- **Host**: mounts the plugin settings section, the `/api/dsh-audiogen/*` route family
  (loopback-only), the generation proxy, audio/history/library serving, and the Agent tools.
  API keys live in the DSH settings document; requests are proxied host-side.
- **Client**: sidebar entry **AI Audio**, the panel with Studio / Library / Voices tabs, and the
  settings card. Interface copy comes from the `en` and `ru` dictionaries; the plugin registers the
  `ru` language and follows the DSH language setting (English default).
- **Data**: under `~/.dsh/dsh-audiogen/` — `audio/`, history JSON, `library/`, and
  `cast-selections.json`.

## Local development

```bash
pnpm install
pnpm run typecheck
pnpm test
pnpm run build      # regenerates lib/
```

Install into a profile from a local checkout:

```bash
dsh plugin --profile web add /absolute/path/to/dsh-audiogen-eng-ru
```

Restart `dsh web` afterwards.

## Status notes

- Multi-vendor request fields follow each vendor's official protocol; gateway/relay endpoints that
  only expose OpenAI-compatible routes are handled with a fallback path.
- Voice browsing and deletion are limited to MiniMax and ElevenLabs (the vendors with a usable
  voice-library API).
- Fork docs: English canonical, Russian translation; upstream Chinese docs are not shipped.
