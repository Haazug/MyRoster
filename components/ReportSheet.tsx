'use client'
import {useState} from 'react'
import {X} from 'lucide-react'
import {REPORT_REASONS} from '@/lib/spotter-social'
export default function ReportSheet({title,onSubmit,onClose}:{title:string;onSubmit:(reason:string)=>Promise<void>;onClose:()=>void}){
 const [reason,setReason]=useState(REPORT_REASONS[0]),[busy,setBusy]=useState(false)
 return <div className="fixed inset-0 z-[95] flex items-end justify-center bg-black/60 p-4 sm:items-center" onClick={onClose}><div onClick={e=>e.stopPropagation()} className="w-full max-w-sm space-y-3 rounded-3xl bg-[#111217] p-5 text-white">
  <div className="flex justify-between"><h2 className="text-lg font-semibold">{title}</h2><button aria-label="Fechar" onClick={onClose}><X className="size-5"/></button></div>
  {REPORT_REASONS.map(r=><label key={r} className="flex items-center gap-2 text-sm"><input type="radio" name="reason" checked={reason===r} onChange={()=>setReason(r)}/>{r}</label>)}
  <button disabled={busy} onClick={async()=>{setBusy(true);await onSubmit(reason);setBusy(false);onClose()}} className="min-h-11 w-full rounded-full bg-white text-sm font-medium text-black">Enviar denúncia</button>
 </div></div>
}
