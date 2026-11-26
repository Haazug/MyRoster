'use client'
import {useCallback,useEffect,useMemo,useState} from 'react'
import Link from 'next/link'
import {Heart,MessageCircle,Share2,Plus,X,Search,Flag} from 'lucide-react'
import {supabase} from '@/lib/supabase'
import {ensureProfile,loadRelations,toggleFollow,followState,profilesById,type SProfile} from '@/lib/spotter-social'
import SpotterAvatar from '@/components/SpotterAvatar'
import ReportSheet from '@/components/ReportSheet'
type Photo={id:string;user_id:string;author:string|null;path:string;caption:string|null;registration:string|null;airport:string|null;created_at:string}
type Comment={id:string;photo_id:string;user_id:string;author:string|null;body:string}
const url=(p:string)=>supabase.storage.from('spotter-photos').getPublicUrl(p).data.publicUrl
async function clean(file:File):Promise<Blob>{ // JPEG novo: remove EXIF/GPS
 const bmp=await createImageBitmap(file,{imageOrientation:'from-image'} as any)
 const k=Math.min(1,1600/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas')
 c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k)
 c.getContext('2d')!.drawImage(bmp,0,0,c.width,c.height)
 return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('falhou')),'image/jpeg',0.85))
}
export default function SpotterFeed({initial='all'}:{initial?:'all'|'following'}){
 const [photos,setPhotos]=useState<Photo[]>([]),[profs,setProfs]=useState<Record<string,SProfile>>({}),[uid,setUid]=useState<string|null>(null),[me,setMe]=useState<string|null>(null),[msg,setMsg]=useState('')
 const [likes,setLikes]=useState<Record<string,string[]>>({}),[comments,setComments]=useState<Record<string,Comment[]>>({}),[rel,setRel]=useState({following:[] as string[],pending:[] as string[],followers:[] as string[]})
 const [tab,setTab]=useState<'all'|'following'|'mine'>(initial),[open,setOpen]=useState(false),[openC,setOpenC]=useState<string|null>(null),[draft,setDraft]=useState(''),[reportFor,setReportFor]=useState<string|null>(null)
 const [file,setFile]=useState<File|null>(null),[caption,setCaption]=useState(''),[reg,setReg]=useState(''),[apt,setApt]=useState(''),[own,setOwn]=useState(false),[busy,setBusy]=useState(false)
 const load=useCallback(async()=>{
  const {data}=await supabase.from('spotter_photos').select('id,user_id,author,path,caption,registration,airport,created_at').order('created_at',{ascending:false}).limit(60)
  const ps=(data as Photo[])||[];setPhotos(ps);profilesById(ps.map(p=>p.user_id)).then(setProfs);const ids=ps.map(p=>p.id);if(!ids.length)return
  const [l,c]=await Promise.all([supabase.from('spotter_likes').select('photo_id,user_id').in('photo_id',ids),supabase.from('spotter_comments').select('id,photo_id,user_id,author,body').in('photo_id',ids).order('created_at')])
  const lm:Record<string,string[]>={};(l.data||[]).forEach((x:any)=>{(lm[x.photo_id]??=[]).push(x.user_id)});setLikes(lm)
  const cm:Record<string,Comment[]>={};(c.data||[]).forEach((x:any)=>{(cm[x.photo_id]??=[]).push(x)});setComments(cm)
 },[])
 useEffect(()=>{load();ensureProfile().then(async r=>{setUid(r.uid);setMe(r.username);if(r.uid)setRel(await loadRelations(r.uid))})},[load])
 const need=()=>{if(!uid){setMsg('Inicia sessão no perfil para participar.');return true}return false}
 const like=async(id:string)=>{if(need())return;const has=(likes[id]||[]).includes(uid!);setLikes(m=>({...m,[id]:has?(m[id]||[]).filter(u=>u!==uid):[...(m[id]||[]),uid!]}));has?await supabase.from('spotter_likes').delete().match({photo_id:id,user_id:uid}):await supabase.from('spotter_likes').insert({photo_id:id,user_id:uid})}
 const follow=async(u:string)=>{if(need())return;const st=await toggleFollow(uid!,u,followState(rel,u));setRel(r=>({...r,following:st==='following'?[...r.following,u]:r.following.filter(x=>x!==u),pending:st==='pending'?[...r.pending,u]:r.pending.filter(x=>x!==u)}))}
 const comment=async(id:string)=>{if(need()||!draft.trim())return;const {error}=await supabase.from('spotter_comments').insert({photo_id:id,user_id:uid,author:me,body:draft.trim().slice(0,300)});if(error)setMsg(error.message);setDraft('');load()}
 const share=async(p:Photo)=>{const link=url(p.path);try{if(navigator.share)await navigator.share({title:p.caption||'Foto no MyRoster',url:link});else{await navigator.clipboard.writeText(link);setMsg('Link copiado.')}}catch{}}
 const report=async(reason:string)=>{if(!reportFor)return;const {error}=await supabase.from('spotter_reports').insert({photo_id:reportFor,reporter:uid,reason});setMsg(error?(error.code==='23505'?'Já denunciaste esta foto.':error.message):'Denúncia enviada. Obrigado.')}
 const del=async(p:Photo)=>{await supabase.storage.from('spotter-photos').remove([p.path]);await supabase.from('spotter_photos').delete().eq('id',p.id);load()}
 const send=async()=>{if(need()||!file||!own)return;setBusy(true);setMsg('')
  try{const blob=await clean(file),path=`${uid}/${Date.now()}.jpg`
   const up=await supabase.storage.from('spotter-photos').upload(path,blob,{contentType:'image/jpeg'});if(up.error)throw up.error
   const ins=await supabase.from('spotter_photos').insert({user_id:uid,author:me,path,caption:caption||null,registration:reg||null,airport:apt||null,declared_own:true});if(ins.error)throw ins.error
   setFile(null);setCaption('');setReg('');setApt('');setOwn(false);setOpen(false);load()
  }catch(e:any){setMsg(e?.message||'Erro ao publicar')}finally{setBusy(false)}}
 const shown=useMemo(()=>photos.filter(p=>tab==='all'||(tab==='mine'?p.user_id===uid:rel.following.includes(p.user_id))),[photos,tab,uid,rel.following])
 return <section className="mx-auto min-h-screen w-full max-w-xl p-5 pb-40 sm:p-8">
  <div className="flex items-center"><h1 className="text-3xl font-semibold">Spotters</h1><div className="ml-auto mr-3"><Link href="/spotters/search" aria-label="Procurar spotters" className="flex size-11 items-center justify-center rounded-full bg-white/10"><Search className="size-5"/></Link></div>
   <button aria-label="Nova foto" onClick={()=>setOpen(true)} className="flex size-11 items-center justify-center rounded-full bg-[#1f88ff] text-white"><Plus className="size-5"/></button></div>
  <div className="mt-4 flex gap-2 text-sm">{([['all','Todos'],['following','A seguir'],['mine','Minhas']] as const).map(([k,l])=><button key={k} onClick={()=>setTab(k)} className={`rounded-full px-4 py-2 ${tab===k?'bg-white text-black':'bg-white/10 text-white/70'}`}>{l}</button>)}</div>
  {msg&&<p className="mt-3 text-sm text-yellow-200">{msg}</p>}
  <div className="mt-6 space-y-8">{shown.map(p=>{const ls=likes[p.id]||[],cs=comments[p.id]||[],liked=!!uid&&ls.includes(uid),pr=profs[p.user_id],name=pr?.username||p.author,st=followState(rel,p.user_id)
   return <article key={p.id}>
    <div className="mb-2 flex items-center gap-2 text-sm"><SpotterAvatar url={pr?.avatar_url} name={name} size={32}/>
     {name?<Link href={`/spotters/u/${name}`} className="font-medium">@{name}</Link>:<span className="font-medium">Spotter</span>}
     {rel.following.includes(p.user_id)&&rel.followers.includes(p.user_id)&&<span className="rounded-full bg-green-400/15 px-2 py-0.5 text-[10px] text-green-300">Amigos</span>}
     {uid&&uid!==p.user_id&&<button onClick={()=>follow(p.user_id)} className="ml-auto rounded-full bg-white/10 px-3 py-1 text-xs">{st==='following'?'A seguir':st==='pending'?'Pedido enviado':'Seguir'}</button>}</div>
    {/* eslint-disable-next-line @next/next/no-img-element */}<img src={url(p.path)} alt={p.caption||p.registration||'Foto de spotter'} loading="lazy" className="w-full rounded-2xl object-cover"/>
    <div className="mt-3 flex items-center gap-4"><button aria-label="Gosto" onClick={()=>like(p.id)} className="flex items-center gap-1.5 text-sm"><Heart className={`size-6 ${liked?'fill-red-500 text-red-500':''}`}/>{ls.length||''}</button>
     <button aria-label="Comentários" onClick={()=>setOpenC(openC===p.id?null:p.id)} className="flex items-center gap-1.5 text-sm"><MessageCircle className="size-6"/>{cs.length||''}</button>
     <button aria-label="Partilhar" onClick={()=>share(p)}><Share2 className="size-6"/></button>
     <span className="ml-auto text-xs text-white/40">{uid===p.user_id?<button onClick={()=>del(p)} className="underline">Apagar</button>:<button aria-label="Denunciar" onClick={()=>need()||setReportFor(p.id)} className="flex items-center gap-1 underline"><Flag className="size-3.5"/>Denunciar</button>}</span></div>
    <p className="mt-2 text-sm">{p.caption}</p><p className="text-xs text-white/45">{[p.registration,p.airport].filter(Boolean).join(' · ')}</p>
    {openC===p.id&&<div className="mt-3 space-y-2 text-sm">{cs.map(c=><p key={c.id}><b>{c.author?`@${c.author}`:'spotter'}</b> {c.body}</p>)}
     <div className="flex gap-2"><input value={draft} onChange={e=>setDraft(e.target.value)} maxLength={300} placeholder="Comentar…" className="min-w-0 flex-1 px-4 py-2"/><button onClick={()=>comment(p.id)} className="rounded-full bg-white px-4 text-sm text-black">Enviar</button></div></div>}
   </article>})}</div>
  {!shown.length&&<p className="py-10 text-center text-sm text-white/40">{tab==='following'?'Segue spotters para ver as fotos deles aqui.':'Ainda não há fotos.'}</p>}
  {reportFor&&<ReportSheet title="Denunciar foto" onSubmit={report} onClose={()=>setReportFor(null)}/>}
  {open&&<div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 p-4 sm:items-center" onClick={()=>setOpen(false)}><div onClick={e=>e.stopPropagation()} className="w-full max-w-sm space-y-3 rounded-3xl bg-[#111217] p-5 text-white">
   <div className="flex justify-between"><h2 className="text-lg font-semibold">Nova foto</h2><button aria-label="Fechar" onClick={()=>setOpen(false)}><X className="size-5"/></button></div>
   {!uid?<p className="text-sm text-white/60">Inicia sessão no <Link href="/profile" className="underline">perfil</Link> para publicar.</p>:<>
   <input type="file" accept="image/*" onChange={e=>setFile(e.target.files?.[0]||null)} className="text-sm"/>
   <input value={caption} onChange={e=>setCaption(e.target.value)} placeholder="Legenda" className="w-full px-4 py-3"/>
   <div className="flex gap-2"><input value={reg} onChange={e=>setReg(e.target.value.toUpperCase())} placeholder="Matrícula" className="w-1/2 px-4 py-3"/><input value={apt} onChange={e=>setApt(e.target.value.toUpperCase())} placeholder="Aeroporto" className="w-1/2 px-4 py-3"/></div>
   <label className="flex items-start gap-2 text-xs text-white/60"><input type="checkbox" checked={own} onChange={e=>setOwn(e.target.checked)} className="mt-0.5"/><span>Declaro que a foto é minha (ou tenho autorização) e dou ao MyRoster licença para a mostrar. Li os <Link href="/terms/spotters" className="underline">termos</Link>.</span></label>
   <button disabled={!file||!own||busy} onClick={send} className="min-h-11 w-full rounded-full bg-white text-sm font-medium text-black disabled:opacity-40">{busy?'A publicar…':'Publicar'}</button></>}
  </div></div>}
 </section>
}
