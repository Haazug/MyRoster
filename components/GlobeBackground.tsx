'use client'
import dynamic from 'next/dynamic'
import { useMapStore } from '@/lib/map-store'
import { useT } from '@/lib/i18n'

const Globe = dynamic(() => import('./GlobeInner'), { ssr: false })

export default function GlobeBackground() {
  const mode = useMapStore((s) => s.view.mode)
  const t = useT()
  const exploring = useMapStore((s) => s.exploring)
  return (
    <div data-exploring={exploring ? 'true' : 'false'} className="globe-bg fixed inset-0 z-0 overflow-hidden bg-[#05070b]">
      <div className="globe-layer absolute inset-0 opacity-80 transition-opacity duration-500"><Globe /></div>
      <div className={`globe-veil pointer-events-none absolute inset-0 ${exploring ? '' : 'bg-black/65 lg:bg-gradient-to-r lg:from-[#05070b]/10 lg:via-[#05070b]/75 lg:to-[#05070b]/95 lg:bg-black/0'}`} aria-hidden="true" />
      <span className="hidden lg:block absolute bottom-24 right-5 rounded-full border border-white/10 bg-black/60 px-3 py-1 text-xs text-white/40">{mode === 'idle' ? t('globe.live') : t('globe.network')}</span>
    </div>
  )
}
