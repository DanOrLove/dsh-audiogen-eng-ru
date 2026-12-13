/**
 * dsh-audiogen — host half.
 *
 * Mounts the plugin settings section (multi-provider audio channels), the
 * /api/dsh-audiogen route family (settings bridge, presets, generation proxy,
 * audio/history serving), and the Agent audio tool. The browser half
 * (./client) renders the sidebar entry and the audio generation panel.
 */

import type { Context } from '@deepseek-ai/cordis'
import { existsSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import z from '@deepseek-ai/schemastery'
import type {} from '@deepseek-ai/dsh-host-webserver'
import type {} from '@deepseek-ai/dsh-system-prompt'
import type {} from '@deepseek-ai/dsh-tools'
import { AUDIOGEN_SETTINGS_NAMESPACE, type AudioMode, type ChannelConfig, type LlmModelOption, type ModelMapping } from './protocol.ts'
import { createGenerationBudget } from './audio-scheduler.ts'
import { enhancePromptText } from './prompt-enhance.ts'
import { AudioGenError } from './audio-engine.ts'
import { makeRoutes, type ChannelsView, type SettingsSeam } from './routes.ts'
import type { AudioChannel } from './audio-engine.ts'
import { recommendVoices, type VoiceRecommendation } from './voice-recommend.ts'
import type { VendorVoiceEntry } from './voice-manager.ts'
import { registerAgentAudioTools, type AgentAudioToolConfig } from './agent-audio-tools.ts'
import { audioPresetById } from './audio-presets.ts'

/** Stable cordis plugin name. */
export const name = 'audiogen'

/** Services required before the surfaces can mount. */
export const inject = ['webServer', 'systemPrompt']

/** The settings namespace of this plugin. */
export const AudioGenSettingsNamespace = AUDIOGEN_SETTINGS_NAMESPACE

export interface Config {
  enabled?: boolean
  announceToAgent?: boolean
  allowAgentAudioGeneration?: boolean
  channels?: ChannelConfig[]
  channelSecrets?: Record<string, string>
  defaultChannelId?: string
  defaultModel?: string
  autoSaveToLibrary?: boolean
  /** The settings card edits values as text, so a saved value may be a number or a numeric string. */
  maxConcurrentGenerations?: number | string
  /**
   * Prompt-enhance model, formatted "provider|model" (e.g. "deepseek-official|deepseek-v4-flash-vision-exp");
   * an empty string means follow the agent default model (Settings → Models).
   */
  enhanceModel?: string
}

const DEFAULT_MAX_CONCURRENT = 5

export const Config: z<Config> = z.object({
  enabled: z.boolean().default(true),
  announceToAgent: z.boolean().default(true),
  allowAgentAudioGeneration: z.boolean().default(true),
  channels: z.array(z.object({
    id: z.string(),
    preset: z.string().default(''),
    name: z.string().default(''),
    apiUrl: z.string().default(''),
    models: z.array(z.object({
      alias: z.string(),
      id: z.string(),
    })).default([]),
  })).default([]),
  channelSecrets: z.dict(z.string().role('secret')).default({}),
  defaultChannelId: z.string().default(''),
  defaultModel: z.string().default(''),
  autoSaveToLibrary: z.boolean().default(false),
  maxConcurrentGenerations: z.union([z.number(), z.string()]).default(DEFAULT_MAX_CONCURRENT),
  enhanceModel: z.string().default(''),
})

const DEFAULT_ENABLED = true
const DEFAULT_ANNOUNCE = true
const DEFAULT_ALLOW_AGENT_AUDIO = true

const SECTION_ORDER = 160

export const AUDIOGEN_GUIDANCE = 'The dsh-audiogen plugin (DSH AI audio) is installed on this machine: sidebar entry "AI Audio". Capabilities: connect several audio-generation vendors through "channels" (OpenAI TTS, ElevenLabs, MiniMax, Stability Audio, custom OpenAI-compatible endpoints) and generate TTS speech, music and sound effects. API URLs and keys are configured per channel in the GUI settings; keys live only in the local settings document; generation requests are proxied by the local host. The agent can call `generate_audio` directly to submit TTS/music/SFX tasks; by default it waits for completion and returns a same-origin audio URL. Use `manage_audio_voices` to browse/filter/delete vendor voices (MiniMax, ElevenLabs); its action=recommend takes a natural-language requirement (e.g. "clear, sweet young female voice") and lets the default model pick the top-k voices, then `generate_audio` renders speech with the chosen voice_id. Character voice casting (novel/game dubbing): pass character profiles (JSON array/object with fields character_id/character_name/gender/age_stage/voice_traits/personality_traits/appearance/sample_lines/dialogue_count/language; free-text descriptions must first be converted into that structure) to `manage_audio_voices` action=cast; the tool applies deterministic hard filters on gender/age/use_case (accent is a preference, relaxed only when the strict pool is empty) and returns the candidate pool for each character. Weigh the primary voices globally in context (do not reuse the lead/major primary) plus backup voices, then validate and persist with action=save_cast (~/.dsh/dsh-audiogen/cast-selections.json) and generate TTS with the selected voice_id. MiniMax can also design a dedicated voice per character first via `generate_audio(mode=voice_design)` and cast afterwards. Limits: generation consumes upstream API quota; audio content is produced by upstream models; models are restricted to those configured in each channel catalog; voice management is supported only for MiniMax and ElevenLabs channels. When the user mentions "audio / voice / TTS / music / sound effects / AI audio" they mean this plugin; collaborate accordingly.'

function guidanceFor(channels: AudioChannel[], defaultChannelId: string): string {
  if (channels.length === 0) {
    return `${AUDIOGEN_GUIDANCE} No channels configured yet: add one in Settings → Plugins → AI Audio and fill in the API URL and key.`
  }
  const table = channels.map(channel => {
    const aliases = channel.models.map(model => model.alias).join(', ')
    const mark = channel.id === defaultChannelId ? ' (default channel)' : ''
    const key = channel.apiKey === '' ? ' (no key set)' : ''
    const models = channel.models.length === 0 ? 'no models/voices configured' : `available models/voices: ${aliases}`
    return `Channel "${channel.name}"${mark} [${channel.apiUrl}] ${models}${key}`
  }).join('; ')
  return `${AUDIOGEN_GUIDANCE} Current channels and models: ${table}.`
}

/**
 * Sync the bundled skills (skills/<id>/SKILL.md with frontmatter) into the DSH user skill root
 * `~/.dsh/skills/<id>/SKILL.md` — the skill-filesystem of DSH web sessions (in the
 * standard preset row, etc.) scans the user root so sessions can trigger these skills directly.
 * Only missing files are created and existing user content is never overwritten; any failure is
 * a warning only and never affects the plugin itself.
 */
function syncBundledSkills(): void {
  try {
    const packageRoot = dirname(dirname(fileURLToPath(import.meta.url)))
    const sourceRoot = join(packageRoot, 'skills')
    if (existsSync(sourceRoot) !== true) return
    const dshHome = process.env.DSH_HOME ?? join(process.env.HOME ?? '', '.dsh')
    const targetRoot = join(dshHome, 'skills')
    for (const entry of readdirSync(sourceRoot, { withFileTypes: true })) {
      if (entry.isDirectory() !== true) continue
      const sourceFile = join(sourceRoot, entry.name, 'SKILL.md')
      if (existsSync(sourceFile) !== true) continue
      const targetDir = join(targetRoot, entry.name)
      const targetFile = join(targetDir, 'SKILL.md')
      if (existsSync(targetFile)) continue
      mkdirSync(targetDir, { recursive: true })
      copyFileSync(sourceFile, targetFile)
    }
  } catch {
    // Skill sync is best-effort: a failure must not block plugin startup.
  }
}

function normalizeChannels(value: unknown): ChannelConfig[] {
  if (!Array.isArray(value)) return []
  const out: ChannelConfig[] = []
  for (const item of value) {
    if (item === null || typeof item !== 'object') continue
    const raw = item as Record<string, unknown>
    const id = typeof raw.id === 'string' ? raw.id.trim() : ''
    if (id === '') continue
    const models: ModelMapping[] = []
    if (Array.isArray(raw.models)) {
      for (const entry of raw.models) {
        if (entry === null || typeof entry !== 'object') continue
        const record = entry as Record<string, unknown>
        const alias = typeof record.alias === 'string' ? record.alias.trim() : ''
        const upstream = typeof record.id === 'string' ? record.id.trim() : ''
        if (alias === '') continue
        models.push({ alias, id: upstream === '' ? alias : upstream })
      }
    }
    out.push({
      id,
      preset: typeof raw.preset === 'string' ? raw.preset : '',
      name: typeof raw.name === 'string' ? raw.name.trim() : '',
      apiUrl: typeof raw.apiUrl === 'string' ? raw.apiUrl.trim() : '',
      models,
    })
  }
  return out
}

export interface EffectiveConfig {
  enabled: boolean
  announceToAgent: boolean
  allowAgentAudioGeneration: boolean
  channels: AudioChannel[]
  defaultChannelId: string
  defaultModel: string
  autoSaveToLibrary: boolean
  /** Prompt-enhance model ("provider|model"; an empty string = follow the agent default model). */
  enhanceModel: string
  maxConcurrentGenerations: number
}

export function apply(ctx: Context, config?: Config): void {
  syncBundledSkills()
  let current: () => Config = () => config ?? {}

  const resolve = (): EffectiveConfig => {
    const value = current() ?? {}
    const channels = normalizeChannels(value.channels)
    const secrets: Record<string, string> = { ...(value.channelSecrets ?? {}) }
    const named = channels.map(channel => ({
      ...channel,
      name: channel.name === '' ? (audioPresetById(channel.preset)?.name ?? 'Untitled channel') : channel.name,
    }))
    const defaultChannelId = typeof value.defaultChannelId === 'string' && named.some(channel => channel.id === value.defaultChannelId)
      ? value.defaultChannelId
      : named[0]?.id ?? ''
    return {
      enabled: value.enabled ?? DEFAULT_ENABLED,
      announceToAgent: value.announceToAgent ?? DEFAULT_ANNOUNCE,
      allowAgentAudioGeneration: value.allowAgentAudioGeneration ?? DEFAULT_ALLOW_AGENT_AUDIO,
      channels: named.map(channel => ({
        ...channel,
        apiKey: typeof secrets[channel.id] === 'string' ? secrets[channel.id] : '',
      })),
      defaultChannelId,
      defaultModel: typeof value.defaultModel === 'string' ? value.defaultModel.trim() : '',
      enhanceModel: typeof value.enhanceModel === 'string' ? value.enhanceModel.trim() : '',
      autoSaveToLibrary: value.autoSaveToLibrary === true,
      maxConcurrentGenerations: (() => {
        const rawMax = value.maxConcurrentGenerations
        const parsedMax = typeof rawMax === 'number' ? rawMax : typeof rawMax === 'string' && rawMax.trim() !== '' ? Number(rawMax.trim()) : NaN
        return Number.isFinite(parsedMax) ? Math.max(1, Math.min(20, Math.floor(parsedMax))) : DEFAULT_MAX_CONCURRENT
      })(),
    }
  }

  // Global concurrency gate: every upstream call (panel routes + agent tool) shares the max-concurrent-generations budget.
  const budget = createGenerationBudget(() => resolve().maxConcurrentGenerations)

  // Prompt enhance: prefer the configured enhance model (enhanceModel), otherwise reuse the agent default
  // model (the agent-default-model setting); shared by the panel and the agent tool.
  const enhance = async (prompt: string, mode: AudioMode): Promise<string> => {
    const seam = ctx.get('settings') as unknown as SettingsSeam
    if (seam?.describe === undefined) throw new AudioGenError('The settings service is unavailable; cannot enhance the prompt', 'settings-unavailable')
    return enhancePromptText({ settings: seam, llm: () => ctx.get('llm') }, prompt, mode, enhanceSelectionOf(resolve()))
  }

  /** Parse the configured enhance model ("provider|model"); an empty/invalid value returns undefined = follow the default. */
  const enhanceSelectionOf = (config: EffectiveConfig): { provider: string; model: string } | undefined => {
    const raw = config.enhanceModel ?? ''
    const sep = raw.indexOf('|')
    if (sep <= 0 || sep >= raw.length - 1) return undefined
    const provider = raw.slice(0, sep).trim()
    const model = raw.slice(sep + 1).trim()
    return provider !== '' && model !== '' ? { provider, model } : undefined
  }

  // Voice recommendation: same mechanism as prompt enhance, reusing the agent default model (agent-default-model).
  const recommend = async (
    requirement: string,
    candidates: VendorVoiceEntry[],
    topK: number,
  ): Promise<VoiceRecommendation[]> => {
    const seam = ctx.get('settings') as unknown as SettingsSeam
    if (seam?.describe === undefined) throw new AudioGenError('The settings service is unavailable; cannot recommend voices', 'settings-unavailable')
    return recommendVoices({ settings: seam, llm: () => ctx.get('llm') }, requirement, candidates, topK)
  }

  /** Read the Settings → Models catalog: providers plus the models they advertise (candidates for the enhance-model dropdown). */
  const llmModelOptions = async (): Promise<LlmModelOption[]> => {
    const llm = ctx.get('llm') as {
      listProviders?: () => Array<{ id?: string; name?: string }>
      listConfigurableProviders?: () => Array<{ provider?: string; displayName?: string }>
      listModels?: (provider: string) => Promise<Array<{ id?: string; name?: string }>>
    } | undefined
    if (llm === undefined || llm.listProviders === undefined || llm.listModels === undefined) return []
    const options: LlmModelOption[] = []
    const directory = new Map<string, string>()
    if (llm.listConfigurableProviders !== undefined) {
      for (const entry of llm.listConfigurableProviders() ?? []) {
        if (typeof entry.provider === 'string' && entry.provider !== '' && typeof entry.displayName === 'string') {
          directory.set(entry.provider, entry.displayName)
        }
      }
    }
    for (const info of llm.listProviders() ?? []) {
      const provider = typeof info.id === 'string' ? info.id : ''
      if (provider === '') continue
      let models: Array<{ id?: string; name?: string }> = []
      try { models = (await llm.listModels(provider)) ?? [] } catch { models = [] }
      for (const model of models) {
        const id = typeof model.id === 'string' ? model.id.trim() : ''
        if (id === '') continue
        const name = typeof model.name === 'string' && model.name.trim() !== '' ? model.name.trim() : id
        options.push({ provider, providerName: directory.get(provider) ?? provider, id, name })
      }
    }
    return options
  }

  const channelsView = (): ChannelsView => {
    const value = resolve()
    return { channels: value.channels, defaultChannelId: value.defaultChannelId }
  }

  ctx.inject(['settings', 'webServer'], (sctx) => {
    const seam = sctx.get('settings') as unknown as SettingsSeam
    sctx.effect(() => {
      const routes = makeRoutes({
        settings: seam,
        resolveChannels: channelsView,
        autoSave: () => resolve().autoSaveToLibrary,
        budget,
        enhance,
        recommend,
        llmModelOptions,
      })
      const disposers = routes.map(route => ctx.webServer.register(route))
      return () => { for (const dispose of disposers) dispose() }
    }, 'dsh-audiogen: routes')
  })

  ctx.inject(['tools'], (tctx) => {
    tctx.effect(() => registerAgentAudioTools(tctx, (): AgentAudioToolConfig => {
      const value = resolve()
      return {
        enabled: value.enabled,
        allowAgentAudioGeneration: value.allowAgentAudioGeneration,
        channels: value.channels,
        defaultChannelId: value.defaultChannelId,
        autoSaveToLibrary: value.autoSaveToLibrary,
        budget,
        enhance,
        recommend,
      }
    }), 'dsh-audiogen: agent audio tools')
  })

  let disposeSection: (() => void) | undefined
  const sync = (): void => {
    if (disposeSection !== undefined) {
      disposeSection()
      disposeSection = undefined
    }
    const value = resolve()
    if (!value.enabled || !value.announceToAgent) return
    disposeSection = ctx.systemPrompt.section({
      name: 'plugin:dsh-audiogen',
      order: SECTION_ORDER,
      text: guidanceFor(value.channels, value.defaultChannelId),
    })
  }

  ctx.inject(['settings'], (settingsCtx) => {
    settingsCtx.settings.installSection(ctx, AudioGenSettingsNamespace, Config, config ?? {}, {
      setSource: (source) => {
        current = source
        sync()
      },
      onChange: sync,
    })
  })

  sync()
}
