// Approximate subsolar point (about 1 degree accuracy), enough to shade day and night on a map.
export function subsolarPoint(date: Date) {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545.0
  const rad = Math.PI / 180
  const g = ((357.529 + 0.98560028 * d) % 360) * rad
  const q = (280.459 + 0.98564736 * d) % 360
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad
  const e = (23.439 - 0.00000036 * d) * rad
  const decl = Math.asin(Math.sin(e) * Math.sin(L))
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L))
  const gmst = (280.46061837 + 360.98564736629 * d) % 360
  const lon = (((ra / rad - gmst + 540) % 360) + 360) % 360 - 180
  return { lat: decl / rad, lon }
}

export function sunAltitude(lat: number, lon: number, sub: { lat: number; lon: number }) {
  const r = Math.PI / 180
  const s = Math.sin(lat * r) * Math.sin(sub.lat * r) + Math.cos(lat * r) * Math.cos(sub.lat * r) * Math.cos((lon - sub.lon) * r)
  return Math.asin(Math.max(-1, Math.min(1, s))) / r
}

// 0 in daylight, 1 in full night, with a soft twilight between +2 and -12 degrees.
export function nightShade(altitudeDeg: number) {
  return Math.max(0, Math.min(1, (2 - altitudeDeg) / 14))
}
