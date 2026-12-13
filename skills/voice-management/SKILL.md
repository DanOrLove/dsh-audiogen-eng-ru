---
name: dsh-audiogen-voice-management
description: "Browse/filter/delete vendor voice libraries (MiniMax, ElevenLabs) and recommend voices from a requirement description (prompt), then reuse the chosen voice for TTS. Use when the user mentions \"voice management / voice list / which voices are available / delete a voice / filter voices / recommend a voice / pick a suitable voice / TTS with a given voice / list of voices\". Unrelated to the local resource library — do not confuse the two."
whenToUse: "When you need to see which voices a channel (MiniMax / ElevenLabs) offers, filter voices by language/keyword, have the model recommend voices from a description (e.g. \"clear, sweet young female voice\"), delete a custom voice, or generate speech with a voice_id you already have."
---

# Vendor voice management (dsh-audiogen)

The plugin provides the `manage_audio_voices` tool, wired to the vendor voice-management APIs:

| Channel | Browse | Delete |
|---|---|---|
| MiniMax | `POST /v1/get_voice` (system presets + voice_cloning/voice_generation custom voices) | `POST /v1/delete_voice` (custom voices only) |
| ElevenLabs | `GET /v1/voices` (owned) + `GET /v1/shared-voices` (community library) | `DELETE /v1/voices/{voice_id}` (owned only) |

## Browse voices (action=list)

```json
{"action": "list", "channel": "MiniMax", "language": "zh", "keyword": "young female", "source": "custom"}
```

- `channel`: the channel name or id from Settings; defaults to the default channel, required when several channels exist.
- `language`: language substring (`en` / `zh` / `ja`, or `Chinese (Mandarin)` and similar).
- `keyword`: free text over the voice name/description/accent/use case (filtered locally).
- `source`: `system` (official presets) | `custom` (MiniMax custom) | `owned` (ElevenLabs owned) | `shared` (ElevenLabs community).
- Each entry contains `voice_id` / `name` / `source` / `deletable` / `description` / `preview_url`.

### ElevenLabs official shared-library filters (server-side parameters, mapping to the official GET /v1/shared-voices)

```json
{"action": "list", "channel": "ElevenLabs", "use_case": "characters_animation", "accent": "british", "gender": "female", "sort": "most_used", "featured": true}
```

| Parameter | Notes |
|---|---|
| `search` | Free-text search over the shared library |
| `use_case` | Use case, e.g. `characters_animation` / `conversational` / `narration` / `gaming` |
| `accent` | Accent, e.g. `british` / `american` / `australian` |
| `gender` | `male` / `female` |
| `age` | Age bracket, e.g. `adult` / `young` / `middle_aged` |
| `locale` | Locale, e.g. `en-us` / `en-gb` |
| `category` | Category, e.g. `animation` |
| `sort` | `most_used` / `random` / `oldest` / `newest` |
| `featured` / `free_users_allowed` / `descriptive` | Boolean filters (only take effect when true) |

These parameters apply to the ElevenLabs shared library only (server-side filtering); owned voices and other channels fall back to local filtering over the same-named fields. MiniMax has no server-side filter endpoint and says so in the returned `note`.

## Recommend voices from a requirement (action=recommend)

```json
{"action": "recommend", "channel": "ElevenLabs", "language": "en", "requirement": "clear, sweet 17-year-old female voice for a lively heroine, British accent", "top_k": 5}
```

- `requirement` (required): the natural-language requirement. The model scores language/perceived age/timbre/use case together.
- `top_k`: number of recommendations (1-10, default 5).
- Candidate pool = the current channel + the passed filters (language/keyword/source + shared-library server-side parameters), widened to a cap of 500 by default; every returned `voice_id` is validated as a real pool member (ids invented by the model are dropped).
- Returns `recommendations`: each with voice fields such as `voice_id` / `name` / `source` / `deletable` / `preview_url` plus `reason` (a short English reason).
- Mechanism: reuses the agent default model (agent-default-model from Settings → Models) and **needs no extra API key**; if no model is configured it asks you to set a default model first.
- Afterwards close the loop with `generate_audio(mode="tts", voice="<voice_id>")`.

## Delete a voice (action=delete)

```json
{"action": "delete", "channel": "MiniMax", "voice_id": "voice_abc123", "confirm": true}
```

- Only voices with `deletable=true` (custom/owned) can be deleted; official/shared/system voices are refused.
- Deletion is irreversible: `confirm: true` is mandatory and `voice_id` must be the exact value returned by `action=list`.

## Closing the loop: chosen voice → TTS

1. `manage_audio_voices(list)` to find a voice that fits, and note its `voice_id`.
2. `generate_audio(mode="tts", voice="<voice_id>", channel="<channel name>", prompt="...")` to generate speech.

MiniMax TTS needs an official voice_id in `voice`; ElevenLabs accepts either the voice name or voice_id in `voice` (gateway channels require voice_id).

## Common errors

- `channel-choice-required`: several channels and none specified → call `manage_audio_voices(list, channel=...)` or ask the user.
- `recommend-requirement-required`: `requirement` missing for a recommendation → add the natural-language description.
- `recommend-no-candidates`: empty candidate pool → confirm the channel voice library is reachable, or relax the filters.
- `recommend-parse-failed`: the model recommendations did not hit the candidate pool → retry, or narrow the candidates by language/keyword first.
- Delete refused (`system`/`shared` read-only): pick a voice with `source=custom`/`owned`.
- Fetch failed: wrong channel API URL/key, or the gateway does not support the voice-management endpoints (Stability and custom OpenAI-compatible channels lack this capability and say so explicitly).
- Gateway channels (e.g. new-api relays) that do not map ElevenLabs' `/v1/voices` and `/v1/shared-voices`: listing and AI recommendation **fall back automatically**
  to the channel's configured voice catalog (`source=channel model`; names only, no preview/language/gender/age metadata), and recommendation/generation still work;
  for the full voice library (previews, descriptions, gender/age filters) add a channel with the official API URL (https://api.elevenlabs.io).

## Character casting (assign voices to several characters)

The above is "one requirement → one voice". If the user has a whole cast (novel/game dubbing) and needs a
primary voice (+ backup voices) per character, use the tool's **action=cast / action=save_cast** actions:

1. `action=cast`: pass `characters` (character-profile JSON array/object with character_name/gender/age_stage/
   voice_traits/personality_traits/appearance/sample_lines/dialogue_count); the tool applies deterministic hard
   filters on gender/age/use_case (accent is a preference, relaxed only when the candidate pool is empty) and returns each character's candidate pool.
2. The agent casts globally in context (do not reuse the lead/major primary voice; one primary + at most 2 backups per character).
3. `action=save_cast`: pass the same `characters` + `selections`; the tool validates that each voice_id belongs to the candidate pool,
   fills in missing backups, flags reuse warnings and persists to `~/.dsh/dsh-audiogen/cast-selections.json`.
4. Generate TTS with the chosen `voice_id`; when no suitable voice exists, first create a dedicated one with
   `generate_audio(mode="voice_design")`.

See the **dsh-audiogen-voice-cast** skill for the full flow, input examples and constraints.
