'use client'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useT } from '@/lib/i18n'
import { IDLE_MS, isFlyPath, isLongFlight } from '@/lib/standby'
import WorldClock from '@/components/WorldClock'

const WAKE = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel'] as const

// On a long flight, after a while without touching the screen, the world clock takes over. Any touch brings the flight back.
export default function StandbyClock() {
  const t = useT()
  const path = usePathname() || ''
  const flying = isFlyPath(path)
  const [on, setOn] = useState(false)

  useEffect(() => {
    if (!flying) { setOn(false); return }
    let timer: ReturnType<typeof setTimeout>
    const arm = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        try {
          if (isLongFlight(JSON.parse(localStorage.getItem('myroster.activePlan') || 'null'))) setOn(true)
        } catch { setOn(true) }
      }, IDLE_MS)
    }
    const wake = () => { setOn(false); arm() }
    WAKE.forEach((e) => window.addEventListener(e, wake, { passive: true }))
    arm()
    return () => { clearTimeout(timer); WAKE.forEach((e) => window.removeEventListener(e, wake)) }
  }, [flying])

  useEffect(() => {
    if (!on) return
    let lock: { release: () => Promise<void> } | null = null
    ;(navigator as any).wakeLock?.request('screen').then((l: any) => { lock = l }).catch(() => {})
    return () => { lock?.release().catch(() => {}) }
  }, [on])

  if (!on) return null
  return (
    <div role="dialog" aria-label={t('clock.title')} className="standby-clock keep-dark fixed inset-0 z-[60] bg-black">
      <WorldClock />
    </div>
  )
}
