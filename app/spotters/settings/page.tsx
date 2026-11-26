'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {supabase} from '@/lib/supabase'
import {ensureProfile,getSettings,profilesById,type Settings,type SProfile} from '@/lib/spotter-social'
import SpotterAvatar from '@/components/SpotterAvatar'
const OPTS:[Settings['chat_who'],string][]=[['all','Todos'],['followers','Só quem me segue'],['none','Ninguém']]
export default function SpotterSettings(){
 const [uid,setUid]=useState<string|null>(null),[st,setSt]=useState<Settings>({chat_who:'all',profile_private:false}),[blocked,setBlocked]=useState<SProfile[]>([]),[msg,setMsg]=useState('')
 useEffect(()=>{ensureProfile().then(async r=>{setUid(r.uid);if(!r.uid)return;setSt(await getSettings(r.uid))
  const {data}=await supabase.from('spotter_blocks').select('blocked').eq('blocker',r.uid);const p=await profilesById((data||[]).map((x:any)=>x.blocked));setBlocked(Object.values(p))})},[])
 const save=async(n:Settings)=>{setSt(n);if(!uid)return;const {error}=await supabase.from('spotter_settings').upsert({user_id:uid,...n},{onConflict:'user_id'});setMsg(error?error.message:'Guardado.')}
 const unblock=async(id:string)=>{if(!uid)return;await supabase.from('spotter_blocks').delete().match({blocker:uid,blocked:id});setBlocked(b=>b.filter(x=>x.user_id!==id))}
 if(!uid)return <section className="mx-auto max-w-xl p-8"><p className="text-white/60">Inicia sessão no <Link className="underline" href="/profile">perfil</Link> para gerir as definições.</p></section>
 return <section className="mx-auto min-h-screen w-full max-w-xl p-5 pb-40 sm:p-8">
  <h1 className="text-3xl font-semibold">Definições</h1>
  {msg&&<p className="mt-3 text-sm text-yellow-200">{msg}</p>}
  <h2 className="mt-8 text-sm font-medium text-white/45">Quem pode enviar-me mensagens</h2>
  <div className="mt-2 flex flex-wrap gap-2">{OPTS.map(([k,l])=><button key={k} onClick={()=>save({...st,chat_who:k})} className={`rounded-full px-4 py-2 text-sm ${st.chat_who===k?'bg-white text-black':'bg-white/10 text-white/70'}`}>{l}</button>)}</div>
  <h2 className="mt-8 text-sm font-medium text-white/45">Perfil</h2>
  <label className="mt-2 flex items-start gap-3 text-sm"><input type="checkbox" checked={st.profile_private} onChange={e=>save({...st,profile_private:e.target.checked})} className="mt-1"/><span>Perfil privado<br/><span className="text-xs text-white/45">Só seguidores aceites veem as tuas fotos. Quem quiser seguir-te envia um pedido que aceitas nos Avisos.</span></span></label>
  <h2 className="mt-8 text-sm font-medium text-white/45">Bloqueados</h2>
  <div className="mt-2">{blocked.map(b=><div key={b.user_id} className="flex items-center gap-3 py-2"><SpotterAvatar url={b.avatar_url} name={b.username} size={36}/><span className="flex-1">@{b.username}</span><button onClick={()=>unblock(b.user_id)} className="rounded-full bg-white/10 px-3 py-1.5 text-xs">Desbloquear</button></div>)}{!blocked.length&&<p className="text-sm text-white/40">Ninguém bloqueado.</p>}</div>
  <Link href="/terms/spotters" className="mt-10 inline-block text-xs text-white/40 underline">Termos e política de fotos</Link>
 </section>
}
