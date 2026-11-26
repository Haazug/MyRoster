'use client'
import {useCallback,useEffect,useState} from 'react'
import Link from 'next/link'
import {supabase} from '@/lib/supabase'
import {ensureProfile,profilesById,type SProfile} from '@/lib/spotter-social'
import SpotterAvatar from '@/components/SpotterAvatar'
type N={id:string;actor:string|null;kind:string;body:string|null;read:boolean;created_at:string}
const TEXT:Record<string,string>={like:'gostou da tua foto',comment:'comentou a tua foto',follow:'começou a seguir-te',follow_request:'quer seguir-te',follow_accept:'aceitou o teu pedido'}
export default function Notifications(){
 const [uid,setUid]=useState<string|null>(null),[list,setList]=useState<N[]>([]),[names,setNames]=useState<Record<string,SProfile>>({}),[done,setDone]=useState<string[]>([])
 const load=useCallback(async(u:string)=>{const {data}=await supabase.from('spotter_notifications').select('id,actor,kind,body,read,created_at').eq('user_id',u).order('created_at',{ascending:false}).limit(60)
  const rows=(data as N[])||[];setList(rows);setNames(await profilesById(rows.map(r=>r.actor||'')))
  if(rows.some(r=>!r.read))await supabase.from('spotter_notifications').update({read:true}).eq('user_id',u).eq('read',false)},[])
 useEffect(()=>{ensureProfile().then(r=>{setUid(r.uid);if(r.uid)load(r.uid)})},[load])
 const accept=async(n:N)=>{if(!uid||!n.actor)return;await supabase.from('spotter_follows').update({status:'accepted'}).match({follower:n.actor,followed:uid});setDone(d=>[...d,n.id])}
 const decline=async(n:N)=>{if(!uid||!n.actor)return;await supabase.from('spotter_follows').delete().match({follower:n.actor,followed:uid});setDone(d=>[...d,n.id])}
 const ask=async()=>{try{await Notification.requestPermission()}catch{}}
 if(!uid)return <section className="mx-auto max-w-xl p-8"><p className="text-white/60">Inicia sessão no <Link className="underline" href="/profile">perfil</Link> para ver os avisos.</p></section>
 return <section className="mx-auto min-h-screen w-full max-w-xl p-5 pb-40 sm:p-8">
  <h1 className="text-3xl font-semibold">Avisos</h1>
  {typeof Notification!=='undefined'&&Notification.permission==='default'&&<button onClick={ask} className="mt-3 text-sm text-[#55a7ff]">Ativar avisos do navegador</button>}
  <div className="mt-4">{list.map(n=>{const a=n.actor?names[n.actor]:null;return <div key={n.id} className="flex items-center gap-3 border-b border-white/[.06] py-3">
   <SpotterAvatar url={a?.avatar_url} name={a?.username}/>
   <div className="min-w-0 flex-1 text-sm">{a?<Link href={`/spotters/u/${a.username}`} className="font-medium">@{a.username}</Link>:<b>Alguém</b>} {TEXT[n.kind]||''}{n.body&&<span className="text-white/50">: “{n.body}”</span>}
    <p className="text-xs text-white/35">{new Date(n.created_at).toLocaleString()}</p></div>
   {n.kind==='follow_request'&&!done.includes(n.id)&&<div className="flex gap-2"><button onClick={()=>accept(n)} className="rounded-full bg-white px-3 py-1.5 text-xs text-black">Aceitar</button><button onClick={()=>decline(n)} className="rounded-full bg-white/10 px-3 py-1.5 text-xs">Recusar</button></div>}
   {!n.read&&<span className="size-2 rounded-full bg-[#1f88ff]"/>}</div>})}</div>
  {!list.length&&<p className="py-10 text-center text-sm text-white/40">Sem avisos por agora.</p>}
 </section>
}
