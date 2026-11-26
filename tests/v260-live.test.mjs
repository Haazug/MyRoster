import assert from 'node:assert/strict'
import { currentFlights, etaExpired } from '../lib/live-model.ts'

const now = Date.parse('2026-11-26T12:00:00Z')
const base = {
  hex: 'A1', callsign: 'TAP93ZS', flightNumber: 'TP93', airlineIata: 'TP', airlineIcao: 'TAP', airlineName: 'TAP',
  from: 'ZRH', to: 'LIS', fromCity: '', toCity: '', altFt: 30000, onGround: false, lat: 40, lon: -8,
  observedAt: now - 60000, updatedAt: now - 60000, expiresAt: now + 3600000, status: 'observed', remainingMinutes: null,
}
assert.equal(currentFlights([base], now).length, 1)
assert.equal(currentFlights([{ ...base, to: 'ZRH' }], now).length, 0, 'same origin and destination is not a route')
assert.equal(etaExpired({ eta: now - 2 * 3600000 }, now), true, 'past ETA is not live')
assert.equal(etaExpired({ eta: now - 10 * 60000 }, now), false, 'a short delay stays live')
assert.equal(etaExpired({}, now), false)
assert.equal(etaExpired({ arrivesAt: now - 3600000 }, now), true)
console.log('v260-live ok')
