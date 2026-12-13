---
name: dsh-audiogen-tts
description: "TTS text-to-speech skill of the DSH AI audio plugin (dsh-audiogen): confirm the channel/model/voice first, then call generate_audio(mode=tts); covers the full MiniMax official t2a_v2 field set (speed/volume/pitch/emotion/sample rate/bitrate/channels/pronunciation dictionary/subtitles/voice modification/dual-voice blending), the equivalent ElevenLabs and Stable Audio parameters, and handling of common errors (voice-required, gateway 404 Invalid URL, etc.)."
whenToUse: "Use when the user asks for narration, dubbing, speech synthesis, TTS, or triggers /audio:tts; MiniMax requires a voice_id."
---
# TTS text-to-speech

## Triggers
- `/audio:tts <text>`
- The user says "read aloud / dub / generate speech"

## Parameters
- text: required, the text to read
- model: optional, a configured model/voice (MiniMax: the speech-2.6/2.8 family)
- voice: optional, the voice; **required for MiniMax** (voice_id, e.g. male-qn-qingse, female-shaonv)
- speed: optional, the speech-rate multiplier (MiniMax 0.5-2.0, default 1)
- format: optional, mp3 / wav / flac / aac / pcm

## Flow
1. Confirm that an audio channel is configured (Settings → Plugins → AI Audio).
2. If the user gave no model and several exist, ask first.
3. Call the `generate_audio` tool with mode=tts.
4. Hand the returned audio URL to the user for playback/download.

## MiniMax official t2a_v2 field reference (POST /v1/t2a_v2)

The engine forwards each field per the official protocol (fields without a value are not sent); all of the following can be passed to `generate_audio` as needed (they only take effect on MiniMax channels):

| Field | Tool parameter | Notes |
| --- | --- | --- |
| model | model | Model: speech-2.8-hd / speech-2.8-turbo / speech-2.6-hd / speech-2.6-turbo / speech-02-hd / speech-02-turbo |
| text | prompt | Text; supports tags such as (laughs) |
| stream | — | Always false (the engine consumes non-streaming responses) |
| voice_setting.voice_id | voice | **Required** voice; account voices can be pulled via "Fetch available models" in Settings |
| voice_setting.speed | speed | 0.5-2.0, default 1 |
| voice_setting.vol | vol | Volume 0-10, default 1 |
| voice_setting.pitch | pitch | Pitch shift -12~12, default 0 |
| voice_setting.emotion | emotion | Emotion: happy / sad / angry / nervous / fearful / bored, etc. |
| voice_setting.text_normalization | text_normalization | Text normalization toggle |
| voice_setting.latex_read | latex_read | Math-formula reading toggle |
| pronunciation_dict.tone | pronunciation_tone | Array of pronunciation-dictionary entries, e.g. ["word/(chu3)(li3)", "story/dangerous"] (each "word/pronunciation") |
| audio_setting.format | format | mp3 / wav / pcm, default mp3 |
| audio_setting.sample_rate | sample_rate | 16000/24000/32000/44100/48000, default 32000 |
| audio_setting.bitrate | bitrate | 64000-320000, default 128000 |
| audio_setting.channel | channel | 1 or 2, default 1 |
| audio_setting.force_cbr | force_cbr | Force CBR encoding |
| subtitle_enable | subtitle_enable | Generate subtitles (the response carries subtitle content) |
| aigc_watermark | aigc_watermark | AIGC watermark |
| language_boost | language_boost | Language boost (model-dependent, e.g. Chinese-English mixed) |
| voice_modify | voice_modify | Voice modification {pitch, intensity, timbre, sound_effects} (supported by speech-2.8 and newer) |
| timbre_weights | timbre_weights | Dual-voice blending [{voice_id, weight}] |

### Gateway/proxy channels
- The official default URL is `https://api.minimaxi.com` (native `/v1/t2a_v2`, full field support).
- If the channel is configured as a New API-style gateway (exposing only the OpenAI-compatible `/v1/audio/speech` and returning 404 Invalid URL for `/v1/t2a_v2`), the engine automatically falls back to `/v1/audio/speech` and puts the official fields into `metadata` for the gateway to merge and forward; field support on such gateways depends on their implementation.
- When the fallback also fails, the error message lists both endpoints and troubleshooting advice.

### Common errors
- `voice-required`: no voice selected — pass voice (voice_id).
- HTTP 404 Invalid URL: the gateway does not route `/v1/t2a_v2` (the fallback has already run).
- `HTTP 400` with a non-zero base_resp.status_code: invalid upstream parameters (e.g. the emotion is not supported by that voice).
