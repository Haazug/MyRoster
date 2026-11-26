'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {useParams} from 'next/navigation'
import {MessageCircle,Lock} from 'lucide-react'
import {supabase} from '@/lib/supabase'
import {ensureProfile,loadRelations,toggleFollow,followState,type SProfile} from '@/lib/spotter-social'
import SpotterAvatar from '@/components/SpotterAvatar'
import ReportSheet from '@/components/ReportSheet'
type Photo={id:string;path:string;caption:string|null;registration:string|null}
const url=(p:string)=>supabase.storage.from('spotter-photos').getPublicUrl(p).data.publicUrl
export default function SpotterProfile(){
 const {username}=useParams<{username:string}>()
 const [p,setP]=useState<SProfile|null>(null),[photos,setPhotos]=useState<Photo[]>([]),[uid,setUid]=useState<string|null>(null),[priv,setPriv]=useState(false),[msg,setMsg]=useState(''),[rep,setRep]=useState(false)
 const [rel,setRel]=useState({following:[] as string[],pending:[] as string[],followers:[] as string[]}),[counts,setCounts]=useState({followers:0,following:0}),[missing,setMissing]=useState(false)
 useEffect(()=>{(async()=>{
  const me=await ensureProfile();setUid(me.uid)
  const {data}=await supabase.from('spotter_profiles').select('user_id,username,name,avatar_url').eq('username',String(username).toLowerCase()).maybeSingle()
  if(!data){setMissing(true);return};setP(data as SProfile)
  const [ph,a,b,s]=await Promise.all([supabase.from('spotter_photos').select('id,path,caption,registration').eq('user_id',data.user_id).order('created_at',{ascending:false}).limit(60),
   supabase.from('spotter_follows').select('follower',{count:'exact',head:true}).eq('followed',data.user_id).eq('status','accepted'),supabase.from('spotter_follows').select('followed',{count:'exact',head:true}).eq('follower',data.user_id).eq('status','accepted'),
   supabase.from('spotter_settings').select('profile_private').eq('user_id',data.user_id).maybeSingle()])
  setPhotos((ph.data as Photo[])||[]);setCounts({followers:a.count||0,following:b.count||0});setPriv(!!s.data?.profile_private)
  if(me.uid)setRel(await loadRelations(me.uid))
 })()},[username])
 if(missing)return <section className="mx-auto max-w-xl p-8"><Link href="/spotters" className="text-sm text-white/50">← Spotters</Link><p className="mt-6 text-white/50">Spotter não encontrado.</p></section>
 if(!p)return <section className="p-8 text-sm text-white/40">A carregar…</section>
 const st=followState(rel,p.user_id),friend=st==='following'&&rel.followers.includes(p.user_id),mine=uid===p.user_id,locked=priv&&!mine&&st!=='following'
 const follow=async()=>{if(!uid){setMsg('Inicia sessão no perfil para seguir.');return};const n=await toggleFollow(uid,p.user_id,st);setRel(r=>({...r,following:n==='following'?[...r.following,p.user_id]:r.following.filter(x=>x!==p.user_id),pending:n==='pending'?[...r.pending,p.user_id]:r.pending.filter(x=>x!==p.user_id)}));setCounts(c=>({...c,followers:Math.max(0,c.followers+(n==='following'?1:st==='following'?-1:0))}))}
 const block=async()=>{if(!uid||!confirm('Bloquear este spotter?'))return;await supabase.from('spotter_blocks').insert({blocker:uid,blocked:p.user_id});await supabase.from('spotter_follows').delete().match({follower:p.user_id,followed:uid});setMsg('Bloqueado.')}
 const report=async(reason:string)=>{const {error}=await supabase.from('spotter_user_reports').insert({reporter:uid,reported:p.user_id,reason});setMsg(error?error.message:'Denúncia enviada. Obrigado.')}
 return <section className="mx-auto min-h-screen w-full max-w-xl p-5 pb-40 sm:p-8">
  <Link href="/spotters" className="text-sm text-white/50">← Spotters</Link>
  <div className="mt-4 flex items-center gap-4"><SpotterAvatar url={p.avatar_url} name={p.username} size={72}/>
   <div className="min-w-0 flex-1"><h1 className="truncate text-2xl font-semibold">@{p.username}{friend&&<span className="ml-2 rounded-full bg-green-400/15 px-2 py-0.5 align-middle text-[10px] text-green-300">Amigos</span>}</h1><p className="text-sm text-white/45">{p.name}</p></div></div>
  <p className="mt-4 text-sm text-white/60"><b>{locked?'–':photos.length}</b> fotos · <b>{counts.followers}</b> seguidores · <b>{counts.following}</b> a seguir</p>
  {msg&&<p className="mt-3 text-sm text-yellow-200">{msg}</p>}
  {!mine&&<div className="mt-4 flex gap-2"><button onClick={follow} className={`min-h-11 flex-1 rounded-full text-sm ${st==='none'?'bg-white text-black':'bg-white/10'}`}>{st==='following'?'A seguir':st==='pending'?'Pedido enviado':priv?'Pedir para seguir':'Seguir'}</button>
   {uid&&<Link href={`/spotters/chat?with=${p.user_id}`} className="flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-sm"><MessageCircle className="size-4"/>Mensagem</Link>}</div>}
  {locked?<div className="mt-10 flex flex-col items-center gap-2 text-center text-sm text-white/50"><Lock className="size-6"/>Este perfil é privado. Segue para ver as fotos.</div>
   :<><div className="mt-6 grid grid-cols-3 gap-1">{photos.map(x=>/* eslint-disable-next-line @next/next/no-img-element */<img key={x.id} src={url(x.path)} alt={x.caption||x.registration||'Foto'} loading="lazy" className="aspect-square w-full object-cover"/>)}</div>
   {!photos.length&&<p className="py-8 text-center text-sm text-white/40">Ainda sem fotos.</p>}</>}
  {!mine&&uid&&<div className="mt-10 flex gap-4 text-xs text-white/40"><button onClick={()=>setRep(true)} className="underline">Denunciar</button><button onClick={block} className="underline">Bloquear</button></div>}
  {rep&&<ReportSheet title="Denunciar spotter" onSubmit={report} onClose={()=>setRep(false)}/>}
 </section>
}
