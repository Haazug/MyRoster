'use client'
import {useEffect,useState} from 'react'
import {X} from 'lucide-react'
const ZONES:[string,string][]=[['Luanda','Africa/Luanda'],['Lisboa','Europe/Lisbon'],['Londres','Europe/London'],['Dubai','Asia/Dubai'],['Joanesburgo','Africa/Johannesburg'],['Tóquio','Asia/Tokyo'],['Sydney','Australia/Sydney'],['São Paulo','America/Sao_Paulo'],['Nova Iorque','America/New_York'],['Los Angeles','America/Los_Angeles']]
const fmt=(tz:string,d:Date,sec=false)=>new Intl.DateTimeFormat('pt-PT',{timeZone:tz,hour:'2-digit',minute:'2-digit',second:sec?'2-digit':undefined,hour12:false}).format(d)
export default function WorldClockFull({onClose}:{onClose:()=>void}){
 const [now,setNow]=useState(new Date())
 useEffect(()=>{const i=setInterval(()=>setNow(new Date()),1000),k=(e:KeyboardEvent)=>e.key==='Escape'&&onClose();window.addEventListener('keydown',k);return()=>{clearInterval(i);window.removeEventListener('keydown',k)}},[onClose])
 return <div role="dialog" aria-label="Relógio mundial" className="fixed inset-0 z-[90] flex flex-col bg-black p-6 text-white sm:p-10" onClick={onClose}>
  <button aria-label="Fechar" onClick={onClose} className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full bg-white/10"><X className="size-5"/></button>
  <div className="my-auto text-center"><p className="text-xs uppercase tracking-widest text-white/40">UTC</p>
   <p className="font-mono text-[18vw] font-light leading-none tabular-nums sm:text-[12vw]">{fmt('UTC',now,true)}</p></div>
  <div className="grid grid-cols-2 gap-x-6 gap-y-5 pb-4 sm:grid-cols-3 lg:grid-cols-5">{ZONES.map(([n,tz])=><div key={tz}><p className="text-xs text-white/40">{n}</p><p className="font-mono text-3xl tabular-nums">{fmt(tz,now)}</p></div>)}</div>
  <p className="pb-2 text-center text-xs text-white/30">Toca para fechar</p></div>
}
