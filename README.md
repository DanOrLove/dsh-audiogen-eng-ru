# 🎧 dsh-audiogen

**AI audio generation for DeepSeek Harness (DSH)** — turn your DSH web GUI into an audio studio: text-to-speech, music, sound effects and voice design, from the sidebar panel or straight from the Agent.

[English](README.md) | [Русский](README.ru.md)

![GitHub](https://img.shields.io/badge/GitHub-DanOrLove%2Fdsh--audiogen--eng--ru-181717?style=flat-square&logo=github)
![license](https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square)
![DSH plugin](https://img.shields.io/badge/DSH-plugin-brightgreen?style=flat-square)
![Node](https://img.shields.io/badge/node-%3E%3D20-blue?style=flat-square)

![Main panel](docs/images/hero.png)

## 🍴 About this fork

This repository is a fork of [shimingming520/dsh-audiogen](https://github.com/shimingming520/dsh-audiogen) (based on upstream 0.4.26). It stays under the **Apache-2.0** license, and the original copyright and attribution notices are retained (see [LICENSE](LICENSE) and [NOTICE](NOTICE)).

What changed compared to upstream:

- **Chinese removed** — the `zh-CN` interface dictionary and `README.zh-CN.md` are gone.
- **Russian added** — a full `ru` interface dictionary is registered by the plugin, so the panel and settings card can be used in Russian.
- **English is canonical** — English keys are the source of truth; the Russian dictionary mirrors them one-to-one.
- **Documentation** is split into [README.md](README.md) (English) and [README.ru.md](README.ru.md) (Russian).

Everything else — the generation engine, channels, tools and skills — is upstream behaviour. Bug reports and PRs for this fork go to [DanOrLove/dsh-audiogen-eng-ru/issues](https://github.com/DanOrLove/dsh-audiogen-eng-ru/issues).

## ✨ Features

- **Four generation modes**: text-to-speech, music, sound effects, and voice design
- **Multi-vendor channels in one place**: MiniMax, ElevenLabs and Stability AI presets, plus any OpenAI-compatible TTS or generic audio POST endpoint added as a custom provider
- **Per-channel model & voice catalogs** with one-click discovery, display aliases, capability categories, and per-model advanced fields (duration, seed, steps, cfg_scale, loop, prompt influence, and ElevenLabs SFX output format split into format/sample rate/bitrate, combined host-side into the single `output_format`, …)
- **Model comparison**: run the same prompt across 2–4 models at once with per-model parameter overrides — results are grouped side by side
- **Prompt enhancement**: rewrite a rough idea into a ready-to-generate description with an LLM (pick any model from *Settings → Models*; falls back to the agent default model)
- **History with one-click restore**: prompt, config, model set *and the original audio* come back into the panel — no regeneration, no extra cost
- **Resource library**: auto-save generated audio (or opt in per run), organized by type — voices / music / SFX / TTS — with search, tags, rename, category moves, and full provenance (channel, model, voice id, prompt, params snapshot). Reuse a voice or music bed instead of regenerating
- **Agent tools**: `generate_audio` and `search_audio_library`, `manage_audio_voices` (vendor voice browsing/deletion + prompt-based voice recommendation + **role voice casting**), plus bundled session skills — the Agent can generate and find audio on demand
- **Role voice casting**: assign a primary voice (+ backups) to each character of a novel/game — `manage_audio_voices` `action=cast` takes character profiles (JSON array/object or a text description structured first) and applies deterministic hard filters (gender/age/use_case strict; accent is a preference relaxed only when the strict pool is empty) per character; the Agent picks voices globally (no primary reuse across lead/major roles) and `action=save_cast` validates membership, auto-fills backups, flags reuse and persists the plan to `~/.dsh/dsh-audiogen/cast-selections.json`; then TTS with the chosen `voice_id` (or design a custom voice first via `generate_audio(mode=voice_design)`)
- **Panel voice management**: a **Voices** tab in the panel header (next to Studio and Library) — browse/filter vendor voices (language/keyword/source + official ElevenLabs shared-voice filters), ask the agent default model to recommend voices for a natural-language requirement (e.g. "a bright, sweet young female voice"), preview, delete account-owned voices (confirmed) and backfill the chosen `voice_id` into the TTS form; **every AI recommendation is recorded automatically** (last 50, shared by panel and Agent) so you can revisit requirements/channels/reasons and reuse a voice later
- **Keys stay local**: API keys live in the local DSH settings document and generation is proxied by the local host; the browser and the Agent never touch plaintext credentials

## 📸 Screenshots

| Generation panel | Resource library |
| --- | --- |
| ![Generation](docs/images/hero.png) | ![Library](docs/images/library.png) |

| Library — full provenance drawer | Channels settings |
| --- | --- |
| ![Library detail](docs/images/library-detail.png) | ![Settings](docs/images/settings-channels.png) |

| Channel editor (model catalog & auto capabilities) | LLM models (Settings → Models) |
| --- | --- |
| ![Channel editor](docs/images/settings-stability.png) | ![Models page](docs/images/models-page.png) |

## 📦 Installation

This fork is **not published on npm** — install it from GitHub or from a local build. A DSH host (Node ≥ 20) is required.

Local clone + build (recommended for development):

```bash
git clone https://github.com/DanOrLove/dsh-audiogen-eng-ru.git
cd dsh-audiogen-eng-ru && pnpm install && pnpm build
dsh plugin --profile web add /absolute/path/to/dsh-audiogen-eng-ru
```

Alternatively, install straight from the repository (no local clone needed; the prebuilt `lib/` bundles shipped in the repo are used — run `pnpm build` yourself if you point DSH at a tree whose `src/` you changed):

```bash
dsh plugin --profile web add github:DanOrLove/dsh-audiogen-eng-ru
```

Restart `dsh web` after install — the sidebar will show the **AI Audio** entry.

## 🚀 Quick start

1. Open **Settings → Plugins → AI Audio**
2. Add a channel: pick a preset provider (+ Add provider) or a custom endpoint (+ Add custom provider)
3. Fill in the API URL, API key, and the model/voice catalog (use *Fetch available models* to import them)
4. Save, then open the **AI Audio** sidebar panel:
   - choose a mode (Speech / Music / Sound effects / Voice design)
   - type your text or prompt (optional: ✨ Enhance prompt)
   - pick a model — or tick **Model comparison** for 2–4 models at once
   - press **Start generation** and play the results, download them, or add them to the resource library

## 🌐 Interface language

The plugin ships two dictionaries — **English** (canonical keys) and **Russian** — and follows the DSH language setting:

- **English is the default**: on a fresh profile the sidebar entry, panel, settings card and library are in English.
- **Russian** is enabled by switching the DSH UI language: **Settings → General → Language → Русский**. The plugin registers the `ru` language, so its strings switch together with the rest of the GUI; no per-plugin switch is needed.
- Chinese is intentionally not shipped by this fork; the upstream `zh-CN` dictionary was removed.

## 🎛 Modes supported by each vendor

| Mode | MiniMax | ElevenLabs | Stability AI | OpenAI-compatible / custom |
| --- | --- | --- | --- | --- |
| TTS | ✅ (`speech-2.8` / `2.6` / `02` / `01` families, account voices) | ✅ (account voices + model catalog) | — | ✅ |
| Music | ✅ (`music-3.0` / `music-2.6` / `music-cover`) | ✅ (`music_v2` / `music_v1`) | ✅ (`stable-audio-*`) | ✅ (generic POST) |
| Sound effects | — | ✅ (`eleven_text_to_sound_v2`, loop / prompt influence / output format as codec+sample rate+bitrate → `output_format`) | ✅ (`stable-audio-*` — same text-to-audio protocol; auto-detected in both Music and SFX) | ✅ (generic POST) |
| Voice design | ✅ (`/v1/voice_design`) | ✅ (`/v1/text-to-voice/design`) | — | — |

## 🤖 Agent usage

| Tool | Purpose |
| --- | --- |
| `generate_audio` | Submit a TTS / music / SFX / voice-design task; waits for completion and returns same-origin audio URLs. Optional `enhance_prompt`, `save_to_library`, per-vendor params. |
| `manage_audio_voices` | Browse/filter the vendor voice libraries (MiniMax, ElevenLabs) with language/keyword/source filters; recommend top-k voices for a natural-language requirement (`action=recommend`, uses the agent default model, ids validated against the pool); **role casting** (`action=cast` prepares per-character filtered candidate pools from character profiles; `action=save_cast` validates + persists the plan); delete account-owned voices (official/shared/system voices are read-only and refused). Then use the returned `voice_id` with `generate_audio` (mode=tts). |
| `search_audio_library` | Search the local resource library (type / category / keyword) and reuse an existing voice, music bed or effect. |

Typical session requests (handleable by the skills bundled with the plugin):

```text
/audio:tts      Read this sentence with a warm voice
/audio:music    Generate a 30-second lo-fi background track
/audio:sfx      Create a sci-fi UI cue
/audio:design   Craft a warm retro synth voice
```

## 🔐 Security & data notes

- API keys are stored in the local DSH settings document; requests are proxied by the local host (`/api/dsh-audiogen/*`, loopback-only routes)
- Generation consumes your upstream provider quota; audio content is produced by the upstream model
- History & library persist under `~/.dsh/dsh-audiogen/`
- Prompt enhancement calls the LLM model you choose (default: agent default model) — no extra API key

## 🛠 Development

```bash
pnpm install
pnpm run typecheck
pnpm test
pnpm run build      # outputs lib/ (host + client bundles)
```

## 📄 License

[Apache-2.0](LICENSE) — original upstream copyright retained; see also [NOTICE](NOTICE).
