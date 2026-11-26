'use client'
import type {ReactNode} from 'react'
import {useMapStore} from '@/lib/map-store'
import Copilot from '@/components/Copilot'
export default function AppContent({children}:{children:ReactNode}){
 const exploring=useMapStore(s=>s.exploring)
 return <>
  <div aria-hidden="true" className={`pointer-events-none fixed inset-x-0 top-0 z-30 h-[calc(env(safe-area-inset-top,0px)+68px)] bg-gradient-to-b from-[#0a0a0a] via-[#0a0a0a]/85 to-transparent lg:hidden ${exploring?'hidden':''}`}/>
  <main aria-hidden={exploring||undefined} inert={exploring||undefined} className={`relative z-10 min-h-screen pt-16 pb-24 sm:pb-40 lg:ml-[440px] xl:ml-[500px] lg:max-w-[760px] ${exploring?'invisible pointer-events-none':''}`}>{children}</main>
  <Copilot/>
 </>
}
