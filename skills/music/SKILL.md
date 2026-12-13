---
name: dsh-audiogen-music
description: "Music-generation skill of the DSH AI audio plugin (dsh-audiogen): call generate_audio(mode=music); covers MiniMax (music-3.0/2.6/cover, lyrics, is_instrumental, audio_setting sample rate 16000-44100 / bitrate 32000-256000 / format mp3-wav-pcm, duration), ElevenLabs (/v1/music, music_v2, duration 3-600s, lyrics_text, force_instrumental) and Stability (stable-audio 2/2.5/3, official v2beta or OpenAI-compatible /v1/audio/speech dual path, seed/steps/cfg_scale/duration)."
whenToUse: "Use when the user asks to generate music, a soundtrack, BGM, instrumental music or a song, or triggers /audio:music; when MiniMax gets no lyrics and instrumental output was not requested, add a verse or set is_instrumental first."
---
# Music generation

## Triggers
- `/audio:music <description>`
- The user says "generate some music / a soundtrack / BGM / instrumental music"

## Parameters
- prompt: required, a style/mood/instrument/duration description
- model: optional, a configured audio model (MiniMax: music-3.0 / music-2.6 / music-cover)
- lyrics: optional, the lyrics; **required for MiniMax music-3.0 / music-cover** (unless is_instrumental=true); separate stanzas with blank lines
- is_instrumental: optional, whether to generate instrumental music (no lyrics/vocals); when true, lyrics may be empty
- duration: optional, seconds (MiniMax usually 5-120s)
- format: optional, MiniMax music supports only mp3 / wav / pcm

## Flow
1. Confirm that a music-capable channel is configured (e.g. MiniMax / Stability Audio / custom).
2. If the user gave no lyrics and did not ask for instrumental output: for MiniMax, write/complete a verse before calling.
3. Call `generate_audio` with mode=music.
4. Return the generated audio URL to the user.

## MiniMax official music_generation field reference (POST /v1/music_generation)

| Field | Tool parameter | Notes |
| --- | --- | --- |
| model | model | music-3.0 / music-2.6 / music-cover |
| prompt | prompt | Music style/mood/instrument description (≤3000 characters) |
| lyrics | lyrics | Lyrics; separate stanzas with blank lines; may be empty in instrumental mode |
| is_instrumental | is_instrumental | Default false; true = instrumental (no lyrics/vocals), so lyrics may be omitted |
| duration | duration | Generation duration (seconds) |
| audio_setting.format | format | **mp3 / wav / pcm** (these three only) |
| audio_setting.sample_rate | sample_rate | **16000 / 24000 / 32000 / 44100** (no 48000) |
| audio_setting.bitrate | bitrate | **32000 / 64000 / 128000 / 256000** |

> The engine validates the music audio_setting against these enums and automatically falls back to the defaults for out-of-range values (format=mp3, sample_rate=44100, bitrate=256000).
> If no lyrics are supplied and instrumental mode is off, the engine reports `lyrics-required` directly (the MiniMax upstream returns 2013 lyrics is required).

## Common errors
- `lyrics-required`: MiniMax music generation needs lyrics, or enable instrumental mode.
- `HTTP 400` containing `2013`: invalid upstream parameters — check the lyrics / audio_setting enums.

## ElevenLabs Music (POST /v1/music, models music_v1 / music_v2)

| Field | Tool/panel parameter | Notes |
| --- | --- | --- |
| model_id | model (music_v2 etc.) | Official enum: music_v1 / music_v2, default music_v1 |
| prompt | prompt | Music/lyrics theme description (cannot be combined with composition_plan; the engine uses prompt) |
| music_length_ms | duration (seconds, auto ×1000) | 3000ms - 600000ms (3s-600s); out-of-range values are clamped automatically |
| lyrics_text | lyrics (lyrics) | Optional lyrics text |
| force_instrumental | is_instrumental (instrumental) | true guarantees no vocals (no lyrics) |
| seed / generation_mode / finetune_* | — | Advanced fields, not exposed yet |

> The response is an audio byte stream (audio/*, usually mp3). Requests carry both `xi-api-key` and `Authorization: Bearer` for compatibility with New API-style gateways (either header works on the official site).

## Stability Stable Audio (official v2beta, multipart/form-data)

Official endpoints (text-to-audio; TTS descriptions / music / SFX all use this endpoint, with different parameters per model):
- `POST /v2beta/audio/stable-audio/text-to-audio` → model `stable-audio-3` (202 async, then poll GET /v2beta/audio/results/{id})
- `POST /v2beta/audio/stable-audio-2/text-to-audio` → models `stable-audio-2` / `stable-audio-2.5` (audio returned synchronously)

| Field | Tool/panel parameter | Notes |
| --- | --- | --- |
| prompt | prompt | Required descriptive prompt (instruments/mood/style/genre, ≤10000 characters) |
| model | model | stable-audio-3 / stable-audio-2.5 / stable-audio-2 |
| duration | duration | Seconds: 3 ≤380 (default 190); 2/2.5 ≤190 (default 190) |
| seed | seed | 0-4294967294, default 0 = random; the same params and seed reproduce the audio |
| steps | steps | Sampling steps: 2 → 30-100 (default 50); 2.5/3 → 4-8 (default 8) |
| cfg_scale | cfg_scale | 1-25: 2 defaults to 7, 2.5/3 default to 1; higher follows the prompt more strictly |
| output_format | format | mp3 / wav |

> The engine clamps the steps/duration ranges per model automatically; a channel whose preset/apiUrl contains `stability`, or whose model name starts with `stable-audio-`, uses the official protocol (custom channels included).

### Dual path (selected automatically)
- **Official v2beta**: apiUrl is `https://api.stability.ai` (including the `/v2beta` and `/v2beta/audio` shapes) → native multipart endpoints (2/2.5 synchronous, 3 async polling).
- **OpenAI-compatible gateway**: apiUrl ends in `/v1` or contains `/audio/speech` (e.g. New API) → `POST {apiUrl}/audio/speech` with JSON:
  `{ "model": "stable-audio-2.5", "input": "<prompt>", "output_format": "mp3", "duration": 30, "seed": 0, "steps": 8, "cfg_scale": 1 }` (the gateway maps that model to the Stable upstream).
- When one side returns `404 Invalid URL` (not routed), the engine automatically retries with the other; parameters are clamped per model on both paths (duration/seed/steps/cfg_scale/output_format).
