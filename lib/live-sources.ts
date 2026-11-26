import 'server-only'
import type { LiveAircraft } from '@/lib/live'

// OpenSky: gratuito, SO uso nao comercial, com limites. Desliga com LIVE_EXTRA_SOURCES=off
export async function openSkyNear(path: string): Promise<LiveAircraft[]> {
  const m = path.match(/^\/point\/(-?[\d.]+)\/(-?[\d.]+)\/(\d+)/)
  if (!m) return []
  const lat = +m[1], lon = +m[2], nm = Math.min(+m[3], 250)
  const dLat = nm / 60, dLon = nm / (60 * Math.max(0.2, Math.cos(lat * Math.PI / 180)))
  const url = `https://opensky-network.org/api/states/all?lamin=${lat - dLat}&lamax=${lat + dLat}&lomin=${lon - dLon}&lomax=${lon + dLon}`
  const res = await fetch(url, { headers: { 'User-Agent': 'MyRoster-personal-project' }, cache: 'no-store', signal: AbortSignal.timeout(6000) })
  if (!res.ok) return []
  const json = await res.json()
  const rows: any[][] = Array.isArray(json?.states) ? json.states : []
  const out: LiveAircraft[] = []
  for (const s of rows) {
    const hex = String(s[0] || '').toUpperCase()
    if (!/^[A-F0-9]{6}$/.test(hex) || typeof s[5] !== 'number' || typeof s[6] !== 'number') continue
    out.push({
      hex, callsign: String(s[1] || '').trim().toUpperCase(), lat: s[6], lon: s[5],
      altFt: typeof s[7] === 'number' ? Math.round(s[7] * 3.28084) : null,
      onGround: Boolean(s[8]),
      gs: typeof s[9] === 'number' ? Math.round(s[9] * 1.94384) : undefined,
      track: typeof s[10] === 'number' ? s[10] : undefined,
      vs: typeof s[11] === 'number' ? Math.round(s[11] * 196.85) : undefined,
      squawk: s[14] || undefined,
    })
  }
  return out
}

export function mergeAircraft(base: LiveAircraft[], ...extras: LiveAircraft[][]) {
  const map = new Map<string, LiveAircraft>()
  for (const a of base) map.set(a.hex, a)
  for (const list of extras) for (const a of list) if (!map.has(a.hex)) map.set(a.hex, a)
  return [...map.values()]
}
