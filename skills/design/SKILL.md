---
name: dsh-audiogen-voice-design
description: "Voice-design skill of the DSH AI audio plugin (dsh-audiogen): call generate_audio(mode=voice_design) and choose a vendor/channel — MiniMax (POST /v1/voice_design, prompt + preview_text) or ElevenLabs (POST /v1/text-to-voice/design, voice_description + preview text of 100-1000 characters, auto-generated when too short; returns previews[].audio_base_64 and generated_voice_id for later TTS reuse)."
whenToUse: "Use when the user asks to design/create a new voice, preview a voice, or triggers /audio:design."
---
# Voice / sound-effect design

## Triggers
- `/audio:design <description>`

## Purpose
- Help the user refine a voice or sound-effect requirement into a reusable description for later TTS/music/sfx generation.
- The output does not generate audio directly; it provides voice-parameter suggestions and the available model/voice list.

## Voice design in the panel/tool (voice_design)
- Supported channels: MiniMax (POST /v1/voice_design, prompt + preview_text) and ElevenLabs (POST /v1/text-to-voice/design).
- MiniMax parameters: `prompt` (voice description), `preview_text` (preview text, any length).
- ElevenLabs parameters: `voice_description` (voice description); the preview text `preview_text` must be 100-1000 characters; when too short `auto_generate_text` is used; the response contains `previews[].audio_base_64` and `generated_voice_id` (that voice_id can be reused in TTS later).
- The top of the panel's voice-design mode lets you switch "Vendor / Channel".

## Flow
1. Ask about the target style, vocal range, emotion and use case.
2. Produce a structured voice description (e.g. warm retro synth, futuristic UI notification).
3. Reuse that description in later generation, previewing via `generate_audio` (mode=voice_design) when needed.
