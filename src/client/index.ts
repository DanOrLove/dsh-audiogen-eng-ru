/**
 * Browser-half entry for dsh-audiogen.
 *
 * Registers locale dictionaries, the settings card (Settings → Plugins → AI
 * Audio), and mounts the sidebar entry + generation panel. DOM mounting
 * failures are logged, never thrown.
 */
import type { Context as ClientContext } from '@deepseek-ai/cordis'
import type { ConnectionHandle } from '@deepseek-ai/dsh-client-connection/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-slots'
import { AudiogenApi } from './api.ts'
import { AudioGenController } from './controller.ts'
import { tt } from './helpers.ts'
import { en, ru, type AudioGenKey } from './locales.ts'
import { mountPanel } from './mount.tsx'
import { mountSidebarEntry } from './sidebar-entry.ts'
import { AudioGenSettingsCard, AudioGenSettingsCardController } from './SettingsCard.tsx'
import { bindAudiogenScope, type AudiogenScope } from './settings-scope.ts'
import { registerAudioToolviews } from './audio-toolview.tsx'

const NS = 'dsh-audiogen'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    'dsh-audiogen': AudioGenKey
  }
}

export const inject = ['slots', 'locale', 'connection', 'sessions']

export function apply(ctx: ClientContext): void {
  // English and Russian are registered one locale at a time: the typed
  // bilingual register() form requires both built-in baselines (including
  // zh-CN), and Chinese is intentionally not shipped by this fork.
  // `ru` is already a language of the DSH locale catalog, so calling
  // addLanguage('ru') here would throw ("already registered") and abort apply().
  ctx.effect(() => ctx.locale.register(NS, 'en', en), 'dsh-audiogen: english dictionary')
  ctx.effect(() => ctx.locale.register(NS, 'ru', ru), 'dsh-audiogen: russian dictionary')
  registerAudioToolviews(ctx)

  const connection = ctx.get('connection') as ConnectionHandle | undefined
  const loopback = connection?.isLoopback === true
  const scope: AudiogenScope = bindAudiogenScope(loopback
    ? (input, init) => fetch(input, init)
    : () => { throw new Error('settings bridge is loopback-only') })

  ctx.effect(() => {
    const disposers = [
      ctx.on('connection/reset', () => { void scope.load() }),
    ]
    return () => { for (const dispose of disposers) dispose() }
  }, 'dsh-audiogen: settings scope invalidation')

  // dsh 0.3 exposes a bundle's configuration through `plugins.bundle.config`
  // (keyed by the bundle's package name). The `settings.plugin.item` slot this
  // plugin was originally written against no longer exists in 0.3, so the card
  // silently never rendered and the plugin had no settings surface at all.
  // The casts bridge the compile-time slot table shipped with the plugin's
  // older `@deepseek-ai/dsh-client-ui-slots` devDependency.
  const settingsCard = new AudioGenSettingsCardController(scope)
  ctx.slots.inject('plugins.bundle.config' as never, () => ctx.slots.register({
    name: 'plugins.bundle.config',
    key: 'dsh-audiogen',
    locale: NS,
    inject: () => settingsCard.inject(),
  } as never, AudioGenSettingsCard as never))

  // A hot-reloaded client module gets a fresh module scope while the DOM it
  // mounted earlier survives, so the newest instance must dispose its
  // predecessor before mounting — otherwise the sidebar stacks one row per
  // reload (and rows from an older plugin version stay behind).
  const UI_DISPOSER_KEY = Symbol.for('dsh-audiogen:ui-disposer')
  const uiRegistry = globalThis as unknown as Record<symbol, (() => void) | undefined>

  let uiDisposer: (() => void) | undefined
  const mountUi = (): void => {
    if (uiDisposer !== undefined) return
    const staleDisposer = uiRegistry[UI_DISPOSER_KEY]
    if (staleDisposer !== undefined) {
      try {
        staleDisposer()
      } catch (error) {
        console.warn('[dsh-audiogen] previous instance dispose failed:', error)
      }
    }
    const controller = new AudioGenController()
    const api = new AudiogenApi()
    const disposers: Array<() => void> = []
    try {
      disposers.push(mountSidebarEntry(controller, tt('entry.label'), tt('entry.tooltip')))
      disposers.push(mountPanel(controller, api, scope))
    } catch (error) {
      console.warn('[dsh-audiogen] mount failed:', error)
    }
    // The settings snapshot is a snapshot: re-read it whenever the panel is
    // opened or the page regains focus, so a channel added elsewhere (another
    // tab, the settings card, a config edit) shows up without a page reload.
    let wasOpen = controller.getSnapshot().panelOpen
    disposers.push(controller.subscribe(() => {
      const open = controller.getSnapshot().panelOpen
      if (open && !wasOpen) void scope.load()
      wasOpen = open
    }))
    const refreshWhenVisible = (): void => {
      if (document.visibilityState === 'visible') void scope.load()
    }
    document.addEventListener('visibilitychange', refreshWhenVisible)
    disposers.push(() => document.removeEventListener('visibilitychange', refreshWhenVisible))
    const disposeAll = (): void => {
      for (const dispose of disposers.splice(0)) dispose()
      if (uiRegistry[UI_DISPOSER_KEY] === disposeAll) delete uiRegistry[UI_DISPOSER_KEY]
    }
    uiDisposer = disposeAll
    uiRegistry[UI_DISPOSER_KEY] = disposeAll
  }
  const unmountUi = (): void => {
    const dispose = uiDisposer
    uiDisposer = undefined
    dispose?.()
  }
  const syncEnabled = (): void => {
    const snapshot = scope.getSnapshot()
    const enabled = snapshot.status === 'ready'
      ? snapshot.value?.enabled ?? true
      : snapshot.status === 'unavailable'
    if (enabled) mountUi()
    else unmountUi()
  }
  scope.subscribe(syncEnabled)
  syncEnabled()
}
