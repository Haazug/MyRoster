import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { IDLE_MS, LONG_FLIGHT_MIN, isFlyPath, isLongFlight } from '../lib/standby.ts'

assert(isFlyPath('/flights/DT-NBJ-LIS/fly'))
assert(isFlyPath('/flights/abc/fly/'))
assert(!isFlyPath('/flights/abc'))
assert(!isFlyPath('/flights/abc/simbrief'))
assert(!isFlyPath('/live'))
assert.equal(isLongFlight({ durationMin: 108 }), false, 'a 108 min flight does not get standby')
assert.equal(isLongFlight({ durationMin: 120 }), true)
assert.equal(isLongFlight({ durationMin: 540 }), true)
assert.equal(isLongFlight({}), true, 'unknown duration is treated as long')
assert.equal(isLongFlight(null), true)
assert.equal(LONG_FLIGHT_MIN, 120)
assert(IDLE_MS >= 30_000 && IDLE_MS <= 300_000)

const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
assert(css.includes('/* clean-ui:start */') && css.includes('/* clean-ui:end */'), 'clean layer is present')
assert(/\.flight-board-head\s*\{\s*display:\s*none/.test(css), 'board headers are hidden')
assert(css.includes('prefers-reduced-motion'), 'motion respects reduced motion')
console.log('v260-standby ok')
