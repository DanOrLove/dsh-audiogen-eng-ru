---
name: dsh-audiogen-voice-cast
description: "Character voice casting — hand character profiles (JSON or text) to the DSH AI audio plugin; manage_audio_voices action=cast applies deterministic hard filters (gender/age/use_case strict, accent relaxable) to produce each character's candidate voice pool, the agent weighs primary voices globally in context (no lead/major reuse) plus backup voices, then action=save_cast validates and persists the plan and TTS is generated. Triggered when the user mentions \"cast voices for characters / character dubbing / assign a voice to each character / casting / character voice sheet / pick voices for novel or game characters\"."
whenToUse: "When the user has a set of characters (novel/game/script) and needs to assign a primary voice (optionally with backups) to each one using MiniMax or ElevenLabs voices, and the input may be structured JSON or natural-language text; or when the casting result should be saved and then used to generate TTS per character."
---

# Character voice casting (dsh-audiogen voice cast)

Casting = **character profiles → deterministic hard filtering (tool) → global trade-off (agent reasoning) → validate & persist (tool) → TTS generation**.
The tool does not reason about "who to pick" (that is this agent's job, keeping the whole-cast global view); it only does verifiable filtering and anti-hallucination validation.

## Step 1: shape the input (JSON or text, but the tool only accepts JSON structures)

The `characters` parameter of `manage_audio_voices` accepts: a JSON array / a single object / a JSON string.
If the user gives natural-language text (e.g. "male lead Musheng, teen, low gloomy voice; female lead Muyao, young, cool and aloof…"),
**first convert it into the structure below** and then call:

```json
{
  "action": "cast",
  "channel": "MiniMax",
  "language": "en",
  "characters": [
    {
      "character_id": "char_musheng",
      "character_name": "Musheng",
      "gender": "male",
      "age_stage": "teen",
      "voice_traits": ["low and gentle", "cold"],
      "personality_traits": ["gloomy", "ruthless", "possessive"],
      "appearance": ["teen; high ponytail; slightly curly black hair; slim build"],
      "sample_lines": [{"text": "...", "emotion_hint": "cold"}],
      "dialogue_count": 300
    },
    {
      "character_id": "char_muyao",
      "character_name": "Muyao",
      "gender": "female",
      "age_stage": "young",
      "voice_traits": ["clear and pleasant", "cool"],
      "personality_traits": ["cool", "proud", "strong"],
      "dialogue_count": 120
    }
  ]
}
```

Field reference:

| Field | Required | Notes |
|---|---|---|
| `character_id` | No | Auto-generated from the character name when absent (`char_<slug>`) |
| `character_name` | Yes | Character name (missing → `cast-character-missing-name`) |
| `gender` | No | male/female (CJK labels are also accepted and normalized) |
| `age_stage` | No | teen/young/middle-aged/old (CJK labels accepted) or an array; an optional `age_stage_source` (explicit/appearance_inferred/unknown) records how trustworthy the age fields are |
| `voice_traits` / `personality_traits` / `appearance` | No | String or array; split and deduplicated on semicolons, commas, slashes and pipes (including their CJK punctuation variants) |
| `sample_lines` | No | Sample lines (the source of voice_design preview_text; at most 3) |
| `dialogue_count` | No | Amount of dialogue: ≥200 → lead, ≥50 → major, otherwise supporting (drives the "no primary reuse" constraint) |
| `language` / `use_case` | No | Language (e.g. zh/en) and use case (e.g. characters_animation); can also be passed at the tool top level |

## Step 2: action=cast to get each character's candidate pool (the tool applies the deterministic hard filters)

```json
{
  "action": "cast",
  "channel": "ElevenLabs",
  "language": "en",
  "use_case": "characters_animation",
  "accent": "british",
  "characters": ["..."]
}
```

Returns each character's `character` (with `importance_tier`), `mapped_filters` (mapped filter conditions + notes) and
`candidate_voices` (each with voice_id/name/source/gender/age/accent/use_case/description/preview_url).

**Filter rules (same as the audio studio project)**:

- `gender`: male → male / female → female; once mapped this is a **hard filter** and is never relaxed.
- `age`: teen/young/adult → young; middle-aged → middle_aged; old → old; **hard filter**.
- `use_case`: **hard filter** (ElevenLabs defaults to `characters_animation`; pass `""` to disable).
- `accent`: **a preference only** — relaxed only when the strict pool is empty (re-filtering the whole pool).
- MiniMax system/custom voices carry no gender/age/use_case metadata: the pool is filtered locally by language (voice_id prefix),
  and ranking relies entirely on name/description, so the agent must judge from the voice descriptions.
- At most 60 candidates per character; excess is truncated and marked in `note`.

## Step 3: global casting (agent reasoning — this is the LLM's job)

Once every character has its candidate pool, weigh them together in context (do not pick per character in isolation):

1. Start from `voice_traits` (timbre texture) and adjust character using `personality_traits` (cool/warm/gloomy/lively/timid/authoritative).
2. Use `gender` + `age_stage` to rule out clearly unsuitable candidates (note `age_stage_source`: with explicit the age is the only basis,
   age words in appearance are auxiliary only).
3. The primary voice must carry long dialogue: clarity, stable volume, and workable neutral/tense/gentle/angry deliveries;
   strongly "effect-like" voices fit backup slots only, unless that is exactly the character's everyday speaking identity.
4. **Lead / major primary voices must not be reused**; supporting voices may reuse one only when no alternative exists, and the reason must say so.
5. One primary voice per character + at most 2 backups (`backup_voice_ids`); `reason` is a short explanation.

## Step 4: action=save_cast to validate and persist

```json
{
  "action": "save_cast",
  "channel": "ElevenLabs",
  "characters": ["... same as cast ..."],
  "selections": [
    {"character_id": "char_musheng", "voice_id": "bjoUrk7s2fY9cu2u67KF", "backup_voice_ids": ["q1h5HGdnfVxp4TXTJRNN"], "reason": "low, gloomy teen voice..."}
  ]
}
```

The tool will:
- recompute the candidate pool with the same rules and validate that `voice_id` belongs to that character's candidates (**invented/stale ids fall back and are marked `tool_fallback`**);
- auto-fill `backup_voice_ids` (at most 2, not duplicated and not equal to the primary voice);
- check lead/major primary-voice reuse (`primary_voice_reused` warnings in `issues`; fix them and save again);
- persist to `~/.dsh/dsh-audiogen/cast-selections.json` (overwriting per channel + character_id).

Returns `selections` (with `selection_status`/`issues`) and `issues`; when `primary_voice_reused` appears, adjust and save again.

## Step 5: generate TTS with the chosen voices

```json
{"mode": "tts", "channel": "ElevenLabs", "voice": "<voice_id>", "prompt": "dialogue text"}
```

- MiniMax `voice` must be an official voice_id (e.g. `Chinese (Mandarin)_Gentleman` or `voice_xxx`).
- If a character has no suitable existing voice, first create a dedicated one with **voice_design** (see the dsh-audiogen-voice-design skill):

```json
{"mode": "voice_design", "prompt": "A cool, proud young female voice with a tender edge: clear timbre, distant manner...", "preview_text": "Pick a line from sample_lines, or write one natural line of dialogue"}
```

  The generated `voiceId` can be written directly into save_cast as that character's primary `voice_id`.

## Common errors

- `cast-characters-parse-failed`: characters is not valid JSON → shape it into an array/object first.
- `cast-character-missing-name`: a character is missing `character_name`.
- `cast-selections-required`: save_cast was called without `selections`.
- `character_count=0` or empty candidates: the language/use_case filters are too strict (try `use_case=""`), or the channel gateway does not support the voice library.
- `channel-choice-required`: several channels and none specified → pass `channel` explicitly (e.g. "ElevenLabs").
- A pool of only shared/system (read-only) voices is fine: cast only needs voice_id, and generation works as usual.
- When a gateway channel has no voice-library endpoints: the cast pool falls back to the channel's configured voice catalog (`source=channel model`,
  no gender/age metadata), so hard filtering does not apply and only names/descriptions can be judged; configure a channel with the official API URL for the full pool.

## How this differs from recommendation

- `action=recommend`: one requirement text (e.g. "clear, sweet 17-year-old female voice") → the plugin LLM returns top-k,
  good for a **quick single-voice recommendation** (no character structure).
- `action=cast` + `save_cast`: **a whole cast** → tool hard filtering + agent global casting + validation and persistence,
  good for **formal casting for novel/game dubbing** (JSON or a text character list).
