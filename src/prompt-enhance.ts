/**
 * Prompt enhancement: reuses the agent's current default model (the provider/model from
 * Settings → Models, i.e. the agent-default-model namespace); the host makes one LLM call to
 * expand the user prompt into a task description better suited for generation. No extra API key.
 *
 * Both the panel's "✨ Enhance prompt" button and the generate_audio enhance_prompt parameter go through here.
 */

import type { AudioMode } from './protocol.ts'
import { AudioGenError } from './audio-engine.ts'

/** Enhancement instructions (system prompt) per generation mode. */
function instructionsFor(mode: AudioMode): string {
  const common = [
    'You are an audio prompt enhancement assistant. The user provides a rough audio generation request;',
    'expand it into a description that can be submitted directly to an audio generation model, in the same language as the user input (Chinese or English).',
    'Output only the enhanced description itself — no explanations, prefixes/suffixes, quotes or code fences.',
    'Preserve the user original intent and do not change its core content; serve the final audio generation.',
    'Keep the description around 200-600 characters.',
  ].join('')
  const perMode: Record<AudioMode, string> = {
    tts: 'This is a text-to-speech (TTS) task: make the text more suitable for reading aloud — conversational, natural, with appropriate emotion tags (e.g. (laughs), (whisper)); avoid hard-to-pronounce words and overly long sentences, add context to complete sentences where needed, but never rewrite the original meaning.',
    music: 'This is a music generation task: expand the style/mood/instruments/structure/rhythmic changes/atmosphere with vocabulary audio models understand (e.g. cinematic orchestral, lo-fi, bpm, strings entering and exiting, melodic motifs, intro/verse/chorus structure); add style suggestions if the user gave none, but keep the original direction.',
    sfx: 'This is a sound-effect generation task: expand the sound material, the action process, spatial quality, rhythm (light to heavy, crisp and short, etc.) and ambience with concrete onomatopoeia and material words; avoid abstract generalities.',
    voice_design: 'This is a voice design task: expand the vocal/voice characteristics — gender and age, range, timbre (low/clear/husky), pace, emotion and personality, suitable use case — with perceivable descriptions that help a speech model synthesize it.',
  }
  return common + perMode[mode]
}

export interface PromptEnhanceDeps {
  /** DSH settings seam (reads agent-default-model). */
  settings: { describe(options?: { redactSecrets?: boolean }): Array<{ ns: unknown; value?: unknown }> }
  /** Host LLM runtime accessor (read lazily, resolved at call time). */
  llm?: () => unknown
}

/** The enhance model explicitly chosen in settings (provider + model). */
export interface EnhanceModelSelection {
  provider: string
  model: string
}

/** Read the agent default model, call the LLM to enhance, and return the enhanced text.
 *  @param override - the enhance model chosen by the user; when missing/empty, fall back to agent-default-model. */
export async function enhancePromptText(
  deps: PromptEnhanceDeps,
  prompt: string,
  mode: AudioMode,
  override?: EnhanceModelSelection,
): Promise<string> {
  const text = prompt.trim()
  if (text === '') throw new AudioGenError('The prompt is empty; nothing to enhance', 'enhance-empty-prompt')
  const selected = override !== undefined && override.provider.trim() !== '' && override.model.trim() !== ''
    ? { provider: override.provider.trim(), model: override.model.trim() }
    : undefined
  const descriptor = selected === undefined
    ? (deps.settings.describe({ redactSecrets: true }) ?? []).find(candidate => String(candidate.ns) === 'agent-default-model')
    : undefined
  const value = selected ?? ((descriptor?.value ?? {}) as { provider?: unknown; model?: unknown })
  const provider = typeof value.provider === 'string' && value.provider.trim() !== '' ? value.provider.trim() : ''
  const model = typeof value.model === 'string' && value.model.trim() !== '' ? value.model.trim() : ''
  if (provider === '' || model === '') {
    throw new AudioGenError('No agent default model found (agent-default-model): configure a default model in Settings → Models first', 'no-default-model')
  }
  const runtime = deps.llm?.() as { stream?: (options: unknown) => AsyncIterable<unknown> } | undefined
  if (runtime === undefined || runtime.stream === undefined) {
    throw new AudioGenError('The host LLM service is unavailable (ctx.llm is not registered)', 'llm-unavailable')
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new DOMException('The operation timed out.', 'TimeoutError')), 30_000)
  timer.unref?.()
  let output = ''
  let terminalFailure = ''
  try {
    for await (const chunk of runtime.stream({
      provider,
      model,
      // dsh-llm's Message.content is a ContentBlock[] (e.g. [{ type: 'text', text }]), not a plain string;
      // passing a string makes the adapter contentHasImage() throw "content.some is not a function", and the host
      // turns that exception into a terminal finish/error chunk, so the text below is never collected.
      messages: [{ role: 'user', content: [{ type: 'text', text }] }],
      system: instructionsFor(mode),
      temperature: 0.7,
      maxTokens: 1200,
      signal: controller.signal,
    })) {
      const record = chunk as { type?: string; text?: string; block?: { type?: string; text?: string }; reason?: { kind?: string; failure?: { message?: string; code?: string } } }
      if (record.type === 'text-delta' && typeof record.text === 'string') {
        output += record.text
      } else if (record.type === 'block-end' && record.block !== undefined
        && record.block.type === 'text' && typeof record.block.text === 'string') {
        output += record.block.text
      } else if (record.type === 'finish' && record.reason !== undefined
        && record.reason.kind !== 'stop' && record.reason.kind !== undefined && terminalFailure === '') {
        const failure = record.reason.failure
        terminalFailure = typeof failure?.message === 'string' && failure.message.trim() !== ''
          ? `${failure.message}${typeof failure.code === 'string' ? ` (${failure.code})` : ''}`
          : `stream ${record.reason.kind}`
      }
    }
  } finally {
    clearTimeout(timer)
  }
  const result = stripFences(output.trim())
  if (result === '') {
    if (terminalFailure !== '') {
      throw new AudioGenError(`Enhancement failed: the LLM call errored (${terminalFailure}). Check that the default model in Settings → Models is usable`, 'enhance-llm-error')
    }
    throw new AudioGenError('The model returned no enhanced content: check that the default model in Settings → Models is usable (or retry later)', 'enhance-empty-result')
  }
  return result
}

/** Strip any ``` code fences the model may have wrapped around the text. */
function stripFences(value: string): string {
  if (value === '') return value
  const withoutFence = value.replace(/^```[a-zA-Z]*\s*\n?/, '').replace(/\n?```\s*$/, '')
  return withoutFence.trim()
}
