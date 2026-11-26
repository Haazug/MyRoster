'use client'
import { useT } from '@/lib/i18n'
import { setTheme, useThemePref } from '@/lib/theme'
import type { ThemePref } from '@/lib/theme-core'

const OPTIONS: [ThemePref, string][] = [['system', 'theme.system'], ['light', 'theme.light'], ['dark', 'theme.dark']]

export function ThemeSelect({ className = '' }: { className?: string }) {
  const t = useT()
  const pref = useThemePref()
  return (
    <div className={className}>
      <p className="text-sm text-white/60">{t('theme.title')}</p>
      <div role="radiogroup" aria-label={t('theme.title')} className="mt-2 inline-flex rounded-full border border-white/10 bg-white/5 p-1">
        {OPTIONS.map(([value, key]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={pref === value}
            onClick={() => setTheme(value)}
            className={`min-h-11 rounded-full px-4 text-sm transition ${pref === value ? 'bg-white text-black' : 'text-white/60'}`}
          >
            {t(key)}
          </button>
        ))}
      </div>
    </div>
  )
}
