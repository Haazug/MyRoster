export const THEME_KEY = 'myroster.theme'
export type ThemePref = 'system' | 'light' | 'dark'
export const THEME_COLORS = { dark: '#0a0a0a', light: '#f4f7fd' } as const

// Anything unknown falls back to dark, which is how the app has always looked.
export function normalizeTheme(v: unknown): ThemePref {
  return v === 'light' || v === 'dark' || v === 'system' ? v : 'dark'
}

export function resolveTheme(pref: ThemePref, systemDark: boolean): 'light' | 'dark' {
  return pref === 'system' ? (systemDark ? 'dark' : 'light') : pref
}

// Runs inside <head> before the first paint, so the page never flashes the wrong theme.
export const THEME_SCRIPT = `(function(){var d=true;try{var s=null;try{s=localStorage.getItem('${THEME_KEY}')||sessionStorage.getItem('${THEME_KEY}')}catch(e){}if(s==='light')d=false;else if(s==='system')d=matchMedia('(prefers-color-scheme: dark)').matches;var r=document.documentElement;r.classList.toggle('dark',d);r.classList.toggle('light',!d);r.style.colorScheme=d?'dark':'light';var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',d?'${THEME_COLORS.dark}':'${THEME_COLORS.light}')}catch(e){document.documentElement.classList.add('dark')}})();`
