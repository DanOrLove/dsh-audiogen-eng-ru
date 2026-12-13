---
name: dsh-audiogen-sfx
description: "Sound-effect skill of the DSH AI audio plugin (dsh-audiogen): call generate_audio(mode=sfx); covers ElevenLabs (/v1/sound-generation, eleven_text_to_sound_v2, loop seamless looping, prompt_influence 0-1, duration_seconds 0.5-30, output_format combined from format/sample_rate/bitrate) plus the equivalent fields and common error handling for MiniMax, Stability and other channels."
whenToUse: "Use when the user asks to generate a sound effect, a notification sound, ambience, a UI sound, or triggers /audio:sfx."
---
# Sound-effect generation

## Triggers
- `/audio:sfx <description>`
- The user says "generate a sound effect / notification sound / ambience"

## Parameters
- prompt: required, the sound-effect description
- model: optional, a configured model (ElevenLabs: eleven_text_to_sound_v2)
- duration: optional, seconds (ElevenLabs 0.5-30; leave empty to let it pick)
- loop: optional, ElevenLabs seamless looping sound effect (eleven_text_to_sound_v2 only)
- prompt_influence: optional, ElevenLabs prompt influence 0-1 (default 0.3; higher follows the prompt more closely and is less random)
- format: optional, ElevenLabs codec name (mp3/pcm/ulaw/alaw/opus); combined with sample_rate and bitrate into a single output_format
- sample_rate: optional, ElevenLabs sample rate in Hz (mp3: 22050/24000/44100; pcm: 8000/16000/22050/24000/32000/44100/48000; ulaw/alaw: 8000 only; opus: 48000 only)
- bitrate: optional, ElevenLabs bitrate in kbps (mp3: 32/48/64/96/128/192, opus: 32 only; 192 needs a Creator plan or above; pcm/ulaw/alaw carry no bitrate)

## Flow
1. Confirm that a sound-effect-capable channel is configured.
2. Call `generate_audio` with mode=sfx.
3. Return the audio URL.

## ElevenLabs Sound Generation (POST /v1/sound-generation)

| Field | Tool/panel parameter | Notes |
| --- | --- | --- |
| text | prompt | Required, the text/description to convert into a sound effect |
| model_id | model | Official enum: eleven_text_to_sound_v2 (default) |
| output_format | format + sample_rate + bitrate | A single enum codec_sample_rate_bitrate (e.g. mp3_22050_32); the panel splits it into "format/sample rate/bitrate" and the engine combines them; mp3 defaults to 44100/128, pcm defaults to 44100, opus is 48000/32 only, ulaw/alaw is 8000 only |
| duration_seconds | duration | 0.5-30 seconds; leave empty to let the prompt infer the best duration |
| loop | loop | Whether to generate a smoothly looping sound effect (eleven_text_to_sound_v2 only) |
| prompt_influence | prompt_influence | 0-1, default 0.3; higher follows the prompt more closely, lower gives more variety |

> The response is audio/mpeg binary. Requests carry both `xi-api-key` and `Authorization: Bearer` for New API-style gateway compatibility.
>
> Gateway auto-fallback: when the channel API URL is not an official ElevenLabs domain and the gateway rejects the
> official protocol (404 Invalid URL / 401 Invalid token, e.g. ai.farmmx.com does not map `/v1/sound-generation`),
> the engine automatically retries with the OpenAI-compatible shape: `POST {base}/audio/speech` + `Authorization: Bearer` +
> `model=eleven_text_to_sound_v2` + the `text/duration_seconds/prompt_influence/loop` fields.
> Direct calls to the official host (api.elevenlabs.io) never fall back, and `output_format` only takes effect on the official endpoint.
> Voice design has no compatible gateway endpoint and reports a clear error instead of waiting forever.
