import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
import { normalizeTheme, resolveTheme, THEME_SCRIPT, THEME_KEY } from '../lib/theme-core.ts'

assert.equal(normalizeTheme('light'), 'light')
assert.equal(normalizeTheme('system'), 'system')
assert.equal(normalizeTheme('dark'), 'dark')
assert.equal(normalizeTheme('rosa'), 'dark', 'unknown values keep the dark look')
assert.equal(normalizeTheme(null), 'dark')
assert.equal(resolveTheme('system', true), 'dark')
assert.equal(resolveTheme('system', false), 'light')
assert.equal(resolveTheme('light', true), 'light')
assert.equal(resolveTheme('dark', false), 'dark')

function run(stored, systemDark, broken = false) {
  const cls = new Set()
  const meta = {}
  const root = { classList: { toggle(c, on) { on ? cls.add(c) : cls.delete(c) }, add(c) { cls.add(c) } }, style: {} }
  vm.runInNewContext(THEME_SCRIPT, {
    localStorage: { getItem: (k) => { if (broken) throw new Error('blocked'); return k === THEME_KEY ? stored : null } },
    sessionStorage: { getItem: () => null },
    matchMedia: () => ({ matches: systemDark }),
    document: { documentElement: root, querySelector: () => ({ setAttribute: (k, v) => { meta[k] = v } }) },
  })
  return { cls, scheme: root.style.colorScheme, color: meta.content }
}

let r = run(null, false)
assert(r.cls.has('dark') && !r.cls.has('light'), 'default is dark even on a light system')
r = run('light', true)
assert(r.cls.has('light') && !r.cls.has('dark'))
assert.equal(r.scheme, 'light')
assert.equal(r.color, '#f4f7fd')
r = run('system', false)
assert(r.cls.has('light'), 'system follows a light OS')
r = run('system', true)
assert(r.cls.has('dark'), 'system follows a dark OS')
r = run('rosa', false)
assert(r.cls.has('dark'), 'garbage in storage is ignored')
r = run('light', false, true)
assert(r.cls.has('dark'), 'blocked storage falls back to dark')

const layout = readFileSync(new URL('../app/layout.tsx', import.meta.url), 'utf8')
assert(!/<html[^>]*className="dark"/.test(layout), 'the layout must not hard-code the dark class')
assert(layout.includes('THEME_SCRIPT'), 'the layout runs the theme script before paint')
const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
assert(css.includes('/* theme-light:start */') && css.includes('/* theme-light:end */'), 'light theme layer is present')
console.log('v260-theme ok')
