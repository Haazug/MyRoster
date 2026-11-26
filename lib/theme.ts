'use client'
import { useSyncExternalStore } from 'react'
import { canStorePreferences } from '@/lib/consent'
import { THEME_COLORS, THEME_KEY, normalizeTheme, resolveTheme, type ThemePref } from '@/lib/theme-core'

type Resolved = 'light' | 'dark'
const query = () => window.matchMedia('(prefers-color-scheme: dark)')

export function readTheme(): ThemePref {
  try { return normalizeTheme(localStorage.getItem(THEME_KEY) || sessionStorage.getItem(THEME_KEY)) } catch { return 'dark' }
}

export function applyTheme(pref: ThemePref) {
  const dark = resolveTheme(pref, query().matches) === 'dark'
  const root = document.documentElement
  root.classList.toggle('dark', dark)
  root.classList.toggle('light', !dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? THEME_COLORS.dark : THEME_COLORS.light)
}

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

// Same rule as the language: kept for the session always, kept for good only with the "preferences" consent.
export function setTheme(pref: ThemePref) {
  try {
    sessionStorage.setItem(THEME_KEY, pref)
    if (canStorePreferences()) localStorage.setItem(THEME_KEY, pref)
    else localStorage.removeItem(THEME_KEY)
  } catch {}
  applyTheme(pref)
  emit()
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  const mq = query()
  const onChange = () => { if (readTheme() === 'system') applyTheme('system'); cb() }
  mq.addEventListener('change', onChange)
  return () => { listeners.delete(cb); mq.removeEventListener('change', onChange) }
}

export const useThemePref = () => useSyncExternalStore<ThemePref>(subscribe, readTheme, () => 'dark')
export const useResolvedTheme = () =>
  useSyncExternalStore<Resolved>(subscribe, () => (document.documentElement.classList.contains('light') ? 'light' : 'dark'), () => 'dark')
