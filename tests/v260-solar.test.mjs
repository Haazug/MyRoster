import assert from 'node:assert/strict'
import { subsolarPoint, sunAltitude, nightShade } from '../lib/solar.ts'

const sol = subsolarPoint(new Date('2026-06-21T12:00:00Z'))
assert(sol.lat > 23.3 && sol.lat < 23.6, 'June solstice declination')
assert(Math.abs(sol.lon) < 2, 'sun is near Greenwich at 12:00 UTC')
const eq = subsolarPoint(new Date('2026-03-20T12:00:00Z'))
assert(Math.abs(eq.lat) < 1, 'equinox declination')
assert(sunAltitude(sol.lat, sol.lon, sol) > 89.9)
assert(sunAltitude(-sol.lat, sol.lon + 180, sol) < -89.9)
assert.equal(nightShade(60), 0)
assert.equal(nightShade(-30), 1)
assert(nightShade(-4) > 0 && nightShade(-4) < 1)
const a = subsolarPoint(new Date('2026-06-21T12:00:00Z'))
const b = subsolarPoint(new Date('2026-06-21T13:00:00Z'))
assert(Math.abs((a.lon - b.lon) - 15) < 0.1, 'the subsolar longitude moves 15 degrees west per hour')
console.log('v260-solar ok')
