'use client'

import { useSyncExternalStore } from 'react'

import { IconButton } from './icon-button'

const THEME_KEY = 'arr.theme'

type ThemeMode = 'light' | 'dark'
type ThemeSource = 'preset' | 'system'
type ThemeState = {
  mode: ThemeMode
  source: ThemeSource
}

let snapshot: ThemeState | null = null
const listeners = new Set<() => void>()

const readPreset = (): ThemeMode | null => {
  try {
    const value = localStorage.getItem(THEME_KEY)
    return value === 'dark' || value === 'light' ? value : null
  } catch {
    return null
  }
}

const readSystemMode = (): ThemeMode =>
  window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'

const readThemeState = (): ThemeState => {
  const preset = readPreset()
  return preset
    ? { mode: preset, source: 'preset' }
    : { mode: readSystemMode(), source: 'system' }
}

const readSnapshot = () => {
  const next = readThemeState()
  if (snapshot?.mode === next.mode && snapshot.source === next.source) {
    return snapshot
  }
  snapshot = next
  return snapshot
}

const applyTheme = (mode: ThemeMode) => {
  if (mode === 'dark') {
    document.documentElement.dataset.theme = 'dark'
  } else {
    delete document.documentElement.dataset.theme
  }
}

const publish = (next: ThemeState) => {
  if (snapshot?.mode === next.mode && snapshot.source === next.source) {
    return
  }
  snapshot = next
  applyTheme(next.mode)
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  applyTheme(readSnapshot().mode)
  const media = window.matchMedia?.('(prefers-color-scheme: dark)')
  const onSystemChange = () => {
    if (!readPreset()) {
      publish({
        mode: media?.matches ? 'dark' : 'light',
        source: 'system',
      })
    }
  }
  const onThemeMode = (event: Event) => {
    const detail = (event as CustomEvent<ThemeState>).detail
    if (detail?.mode === 'dark' || detail?.mode === 'light') {
      publish(detail)
    }
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_KEY || event.key === null) {
      publish(readThemeState())
    }
  }

  media?.addEventListener('change', onSystemChange)
  window.addEventListener('arr:theme-mode', onThemeMode)
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    media?.removeEventListener('change', onSystemChange)
    window.removeEventListener('arr:theme-mode', onThemeMode)
    window.removeEventListener('storage', onStorage)
  }
}

const getSnapshot = () => {
  if (typeof window === 'undefined') {
    return null
  }
  return readSnapshot()
}

const getServerSnapshot = () => null

const uiLanguage = () =>
  typeof document !== 'undefined' &&
  document.documentElement.lang.toLowerCase().startsWith('en')
    ? 'en'
    : 'de'

const themeLabel = (state: ThemeState | null) => {
  const english = uiLanguage() === 'en'
  if (!state) {
    return english ? 'Toggle color mode' : 'Farbschema wechseln'
  }
  const target = state.mode === 'dark' ? 'light' : 'dark'
  if (english) {
    return `Switch to ${target} mode (currently ${state.mode}, ${state.source})`
  }
  const targetText = target === 'light' ? 'hellen' : 'dunklen'
  const currentText = state.mode === 'light' ? 'hell' : 'dunkel'
  const sourceText = state.source === 'system' ? 'System' : 'Voreinstellung'
  return `Zum ${targetText} Modus wechseln (aktuell ${currentText}, ${sourceText})`
}

// Light/dark choice per +wit/design design-tokens.md: stored preference key
// `arr.theme`. Missing or invalid values derive the effective mode from
// prefers-color-scheme, including live changes; activation stores only the
// opposite explicit light/dark mode and never exposes a system target.
// The matching pre-paint script lives in the root layout <head>.
export function ThemeToggle() {
  const state = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  )

  const target = state?.mode === 'dark' ? 'light' : 'dark'
  const label = themeLabel(state)

  return (
    <IconButton
      aria-label={label}
      disabled={!state}
      icon={target === 'light' ? 'sun' : 'moon'}
      onClick={() => {
        if (!state) {
          return
        }
        const next: ThemeState = {
          mode: state.mode === 'dark' ? 'light' : 'dark',
          source: 'preset',
        }
        localStorage.setItem(THEME_KEY, next.mode)
        // a mode choice wins over a dev variant — clear it so the
        // pushed theme applies, and reset the dev switcher's select
        localStorage.removeItem('theme-variant')
        delete document.documentElement.dataset.variant
        publish(next)
        window.dispatchEvent(
          new CustomEvent<ThemeState>('arr:theme-mode', { detail: next }),
        )
      }}
      title={label}
    />
  )
}
