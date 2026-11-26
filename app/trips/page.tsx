'use client'
import Link from 'next/link'
import {useEffect,useMemo,useState} from 'react'
import {Search,MoreHorizontal,Play,CalendarPlus,Trash2} from 'lucide-react'
import {useLocalStorage} from '@/lib/use-local-storage'
import type {RosterFlight} from '@/lib/roster-data'
import {tripState,calendarEvent,rescheduleTrip} from '@/lib/flight-workflow'
import {displayFlightNumber} from '@/lib/live-model'
import {AirlineLogo} from '@/components/AirlineLogo'
import {useT,useLang} from '@/lib/i18n'
type Item={f:RosterFlight;kind:'booking'|'log';status:string}
export default function TripsPage(){
 const [bookings,setBookings]=useLocalStorage<RosterFlight[]>('myroster.bookings',[])
 const [logs,setLogs]=useLocalStorage<RosterFlight[]>('myroster.logs',[])
 const [editing,setEditing]=useState<string|null>(null),[newTime,setNewTime]=useState(''),[error,setError]=useState('')
 const [now,setNow]=useState(Date.now()),t=useT(),lang=useLang(s=>s.lang)
 useEffect(()=>{const update=()=>setNow(Date.now()),timer=setInterval(update,15000);window.addEventListener('focus',update);document.addEventListener('visibilitychange',update);return()=>{clearInterval(timer);window.removeEventListener('focus',update);document.removeEventListener('visibilitychange',update)}},[])
 const open=(f:RosterFlight)=>{if(['completed','cancelled'].includes(tripState(f,now)))return;if(f.plan)localStorage.setItem('myroster.activePlan',JSON.stringify({...f.plan,id:f.planId||f.plan.id,scheduleId:f.scheduledAt?f.id:undefined}))}
 const href=(f:RosterFlight)=>tripState(f,now)==='completed'?'/logs':tripState(f,now)==='cancelled'?'/trips':f.plan?`/flights/${encodeURIComponent(f.planId||f.plan.id||f.id)}/fly`:`/route/${f.airlineIata}/${f.orig}-${f.dest}`
 const calendar=(f:RosterFlight)=>{if(!f.scheduledAt)return;const body=calendarEvent(f.id,`${f.flightNumber} · ${f.orig} → ${f.dest}`,f.scheduledAt,f.plan?.durationMin||60,`${location.origin}/trips`);const url=URL.createObjectURL(new Blob([body],{type:'text/calendar'}));const a=document.createElement('a');a.href=url;a.download=`myroster-${f.id}.ics`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 const items:Item[]=useMemo(()=>{
  const seen=new Set<string>(),out:Item[]=[]
  for(const f of bookings){seen.add(f.id);out.push({f,kind:'booking',status:tripState(f,now)})}
  for(const f of logs)if(!seen.has(f.id))out.push({f,kind:'log',status:'completed'})
  return out
 },[bookings,logs,now])
 const when=(f:RosterFlight)=>Number(f.scheduledAt||(f as any).departure)||0
 const live=items.filter(i=>i.status==='running')
 const planned=items.filter(i=>['scheduled','delayed'].includes(i.status)).sort((a,b)=>when(a.f)-when(b.f))
 const recorded=items.filter(i=>['completed','cancelled'].includes(i.status)).sort((a,b)=>when(b.f)-when(a.f))
 const fmtDate=(n:number)=>n?new Date(n).toLocaleDateString(lang,{day:'2-digit',month:'short',year:'numeric'}):''
 const fmtTime=(n:number)=>n?new Date(n).toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit'}):''
 const dur=(f:RosterFlight)=>{const m=Number((f as any).actualMin??f.plan?.durationMin??0);return m?`${Math.floor(m/60)}h ${String(m%60).padStart(2,'0')}m`:''}
 const remove=(i:Item)=>{if(i.kind==='log'){if(confirm(t('logs.confirm')))setLogs(logs.filter(x=>x.id!==i.f.id))}else setBookings(bookings.filter(b=>b.id!==i.f.id))}
 const row=(i:Item)=>{const {f,kind,status}=i;const target=kind==='log'?'/logs/'+encodeURIComponent(f.id):href(f)
  return <article key={(kind==='log'?'l-':'b-')+f.id} className="border-b border-white/[.06] py-4">
   <div className="flex items-start gap-3">
    <Link href={target} onClick={()=>kind==='booking'&&open(f)} className="min-w-0 flex-1">
     <p className="text-2xl font-semibold tracking-tight">{f.orig} <span className="text-white/30">→</span> {f.dest}</p>
     <p className="mt-1.5 flex items-center gap-2 text-sm text-white/50"><AirlineLogo iata={f.airlineIata} name={f.airlineName} size="sm" showText={false}/>{displayFlightNumber(f.flightNumber,f.airlineIata)||(f as any).callsign||f.flightNumber}</p>
    </Link>
    <div className="shrink-0 text-right text-xs text-white/45">
     {status==='running'&&<p className="text-green-300">{t('trip.running')}</p>}{status==='delayed'&&<p className="text-amber-300">{t('trip.delayed')}</p>}{status==='cancelled'&&<p className="text-red-300">{t('trip.cancelled')}</p>}
     <p>{fmtDate(when(f))}{status==='scheduled'||status==='delayed'?` · ${fmtTime(when(f))}`:''}</p>
     <p>{[dur(f),(f as any).distanceNm?`${(f as any).distanceNm} NM`:''].filter(Boolean).join(' · ')}</p>
    </div>
    <details className="relative"><summary aria-label={t('board.actions')} className="flex size-9 cursor-pointer list-none items-center justify-center rounded-full text-white/40 [&::-webkit-details-marker]:hidden"><MoreHorizontal className="size-5"/></summary>
     <div className="absolute right-0 z-20 mt-1 flex w-52 flex-col rounded-2xl bg-[#17181c] p-1.5 text-sm text-white shadow-xl">
      {kind==='booking'&&status!=='cancelled'&&status!=='completed'&&<Link onClick={()=>open(f)} href={href(f)} className="flex min-h-11 items-center gap-2 rounded-xl px-3 hover:bg-white/10"><Play className="size-4"/>{t(status==='scheduled'||status==='delayed'?'trip.start':'trip.open')}</Link>}
      {kind==='booking'&&f.scheduledAt&&status!=='cancelled'&&<button onClick={()=>calendar(f)} className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-left hover:bg-white/10"><CalendarPlus className="size-4"/>{t('schedule.calendar')}</button>}
      {kind==='booking'&&f.scheduledAt&&!['running','completed'].includes(status)&&<button onClick={()=>{setEditing(f.id);setNewTime('');setError('')}} className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-left hover:bg-white/10">{t('schedule.reschedule')}</button>}
      <button onClick={()=>remove(i)} className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-left text-red-300 hover:bg-white/10"><Trash2 className="size-4"/>{t(kind==='log'?'logs.delete':'trip.remove')}</button>
     </div></details>
   </div>
   {editing===f.id&&<form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={e=>{e.preventDefault();try{const changed=rescheduleTrip(f,new Date(newTime).getTime());setBookings(rows=>rows.map(b=>b.id===f.id?changed:b));setEditing(null)}catch{setError(t('schedule.future'))}}}><label className="text-xs">{t('schedule.reschedule')}<input aria-label={t('schedule.reschedule')} required type="datetime-local" value={newTime} onChange={e=>setNewTime(e.target.value)} className="mt-1 block min-h-11 px-3"/></label><button className="min-h-11 px-3 text-sm text-[#55a7ff]">{t('schedule.save')}</button><button type="button" onClick={()=>setEditing(null)} className="min-h-11 px-3 text-sm text-white/50">{t('back')}</button></form>}
  </article>}
 const section=(title:string,list:Item[])=>list.length?<div className="mt-8"><h2 className="text-sm font-medium text-white/45">{title}</h2><div className="mt-1">{list.map(row)}</div></div>:null
 return <section className="min-h-screen p-5 pb-40 sm:p-8">
  <h1 className="text-3xl font-semibold">{t('trip.title')}</h1>
  <Link href="/search" className="mt-5 flex min-h-12 items-center gap-3 rounded-full bg-white/[.06] px-4 text-sm text-white/45"><Search className="size-4"/>{t('search.placeholder')}</Link>
  {error&&<p role="status" className="mt-3 text-sm text-amber-200">{error}</p>}
  {section('Live',live)}{section('Agendadas',planned)}{section('Recorded',recorded)}
  {!items.length&&<p className="py-10 text-sm text-white/40">{t('trip.empty')}</p>}
 </section>
}
