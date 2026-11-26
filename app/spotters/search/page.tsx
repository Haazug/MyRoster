'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {Search,MessageCircle} from 'lucide-react'
import {supabase} from '@/lib/supabase'
import {ensureProfile,loadRelations,toggleFollow,followState,type SProfile} from '@/lib/spotter-social'
import SpotterAvatar from '@/components/SpotterAvatar'
export default function SpotterSearch(){
 const [q,setQ]=useState(''),[res,setRes]=useState<SProfile[]>([]),[uid,setUid]=useState<string|null>(null),[rel,setRel]=useState({following:[] as string[],pending:[] as string[],followers:[] as string[]}),[msg,setMsg]=useState('')
 useEffect(()=>{ensureProfile().then(async({uid,username})=>{setUid(uid);if(uid&&!username)setMsg('Define um username no teu perfil para apareceres aqui e receberes mensagens.');if(uid)setRel(await loadRelations(uid))})},[])
 useEffect(()=>{const id=setTimeout(async()=>{const term=q.trim().replace(/[%,()*.:_]/g,'');if(term.length<2){setRes([]);return}
  const {data}=await supabase.from('spotter_profiles').select('user_id,username,name,avatar_url').or(`username.ilike.%${term}%,name.ilike.%${term}%`).limit(20);setRes((data as SProfile[])||[])},300);return()=>clearTimeout(id)},[q])
 const follow=async(t:string)=>{if(!uid){setMsg('Inicia sessão no perfil para seguir.');return};const st=await toggleFollow(uid,t,followState(rel,t));setRel(r=>({...r,following:st==='following'?[...r.following,t]:r.following.filter(x=>x!==t),pending:st==='pending'?[...r.pending,t]:r.pending.filter(x=>x!==t)}))}
 return <section className="mx-auto min-h-screen w-full max-w-xl p-5 pb-40 sm:p-8">
  <Link href="/spotters" className="text-sm text-white/50">← Spotters</Link>
  <h1 className="mt-3 text-3xl font-semibold">Procurar spotters</h1>
  <label className="mt-5 flex min-h-12 items-center gap-3 rounded-full bg-white/[.06] px-4"><Search className="size-4 text-white/40"/><input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Username ou nome" className="min-w-0 w-full"/></label>
  {msg&&<p className="mt-3 text-sm text-yellow-200">{msg}</p>}
  <div className="mt-4">{res.map(p=>{const st=followState(rel,p.user_id),friend=st==='following'&&rel.followers.includes(p.user_id);return <div key={p.user_id} className="flex items-center gap-3 border-b border-white/[.06] py-3">
   <SpotterAvatar url={p.avatar_url} name={p.username}/>
   <Link href={`/spotters/u/${p.username}`} className="min-w-0 flex-1"><p className="truncate font-medium">@{p.username}{friend&&<span className="ml-2 rounded-full bg-green-400/15 px-2 py-0.5 text-[10px] text-green-300">Amigos</span>}</p><p className="truncate text-xs text-white/45">{p.name}</p></Link>
   {uid!==p.user_id&&<><Link href={`/spotters/chat?with=${p.user_id}`} aria-label="Mensagem" className="flex size-10 items-center justify-center rounded-full bg-white/10"><MessageCircle className="size-4"/></Link>
   <button onClick={()=>follow(p.user_id)} className={`rounded-full px-4 py-2 text-xs ${st==='none'?'bg-white text-black':'bg-white/10'}`}>{st==='following'?'A seguir':st==='pending'?'Pedido enviado':'Seguir'}</button></>}
  </div>})}</div>
  {q.trim().length>=2&&!res.length&&<p className="py-8 text-center text-sm text-white/40">Ninguém encontrado. Só aparecem spotters que já abriram esta área com sessão iniciada.</p>}
 </section>
}
