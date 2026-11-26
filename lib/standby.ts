export const IDLE_MS = 300_000
export const LONG_FLIGHT_MIN = 120

export function isFlyPath(path: string) {
  return /^\/flights\/[^/]+\/fly\/?$/.test(path)
}

// Standby is for long flights only. If the plan has no known duration we assume it is long, so the feature is never silently dead.
export function isLongFlight(plan: unknown): boolean {
  const p = (plan || {}) as Record<string, unknown>
  const m = Number(p.durationMin ?? p.blockMin ?? p.airborneMin ?? p.minutes)
  return Number.isFinite(m) && m > 0 ? m >= LONG_FLIGHT_MIN : true
}
