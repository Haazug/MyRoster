'use client'
import {useCallback,useEffect,useState} from 'react'
import Link from 'next/link'
import {supabase} from '@/lib/supabase'
type Photo={id:string;user_id:string;author:string|null;path:string;caption:string|null;registration:string|null;airport:string|null}
const url=(p:string)=>supabase.storage.from('spotter-photos').getPublicUrl(p).data.publicUrl
// Re-codifica em JPEG via canvas: remove EXIF (incl. localizacao GPS).
async function clean(file:File):Promise<Blob>{
 const bmp=await createImageBitmap(file,{imageOrientation:'from-image'} as any)
 const k=Math.min(1,1600/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas')
 c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k)
 c.getContext('2d')!.drawImage(bmp,0,0,c.width,c.height)
 return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('falhou')),'image/jpeg',0.85))
}
export default function SpottersPage(){
 const [photos,setPhotos]=useState<Photo[]>([]),[uid,setUid]=useState<string|null>(null),[busy,setBusy]=useState(false),[msg,setMsg]=useState('')
 const [file,setFile]=useState<File|null>(null),[caption,setCaption]=useState(''),[reg,setReg]=useState(''),[apt,setApt]=useState(''),[own,setOwn]=useState(false)
 const load=useCallback(async()=>{const {data}=await supabase.from('spotter_photos').select('id,user_id,author,path,caption,registration,airport').order('created_at',{ascending:false}).limit(60);setPhotos((data as Photo[])||[])},[])
 useEffect(()=>{load();supabase.auth.getUser().then(({data})=>setUid(data.user?.id||null))},[load])
 const send=async()=>{
  if(!uid||!file||!own)return;setBusy(true);setMsg('')
  try{
   const blob=await clean(file),path=`${uid}/${Date.now()}.jpg`
   const up=await supabase.storage.from('spotter-photos').upload(path,blob,{contentType:'image/jpeg'});if(up.error)throw up.error
   const author=(JSON.parse(localStorage.getItem('myroster.profile')||'{}').username)||null
   const ins=await supabase.from('spotter_photos').insert({user_id:uid,author,path,caption:caption||null,registration:reg||null,airport:apt||null,declared_own:true});if(ins.error)throw ins.error
   setFile(null);setCaption('');setReg('');setApt('');setOwn(false);setMsg('Publicada.');load()
  }catch(e:any){setMsg(e?.message||'Erro ao publicar')}finally{setBusy(false)}}
 const report=async(id:string)=>{if(!uid){setMsg('Inicia sessão para denunciar.');return};const {error}=await supabase.from('spotter_reports').insert({photo_id:id,reporter:uid,reason:'denuncia'});setMsg(error?error.message:'Denúncia enviada. Obrigado.')}
 const del=async(p:Photo)=>{await supabase.storage.from('spotter-photos').remove([p.path]);await supabase.from('spotter_photos').delete().eq('id',p.id);load()}
 return <section className="min-h-screen p-5 pb-40 sm:p-8"><h1 className="text-3xl font-semibold">Spotters</h1><p className="mt-2 text-sm text-white/45">Fotos tiradas por ti. Só publica o que é teu.</p>
  {uid?<div className="mt-6 max-w-md space-y-3 rounded-3xl bg-white/[.05] p-4">
   <input type="file" accept="image/*" onChange={e=>setFile(e.target.files?.[0]||null)} className="text-sm"/>
   <input value={caption} onChange={e=>setCaption(e.target.value)} placeholder="Legenda" className="w-full rounded-xl bg-white/10 p-3 text-sm"/>
   <div className="flex gap-2"><input value={reg} onChange={e=>setReg(e.target.value.toUpperCase())} placeholder="Matrícula" className="w-1/2 rounded-xl bg-white/10 p-3 text-sm"/><input value={apt} onChange={e=>setApt(e.target.value.toUpperCase())} placeholder="Aeroporto" className="w-1/2 rounded-xl bg-white/10 p-3 text-sm"/></div>
   <label className="flex items-start gap-2 text-xs text-white/60"><input type="checkbox" checked={own} onChange={e=>setOwn(e.target.checked)} className="mt-0.5"/><span>Declaro que a foto é minha (ou tenho autorização) e dou ao MyRoster licença para a mostrar. Li os <Link href="/terms/spotters" className="underline">termos</Link>.</span></label>
   <button disabled={!file||!own||busy} onClick={send} className="min-h-11 w-full rounded-full bg-white text-sm font-medium text-black disabled:opacity-40">{busy?'A publicar…':'Publicar'}</button></div>
  :<p className="mt-6 text-sm text-white/50">Inicia sessão no <Link href="/profile" className="underline">perfil</Link> para publicar.</p>}
  {msg&&<p className="mt-3 text-sm text-yellow-200">{msg}</p>}
  <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">{photos.map(p=><figure key={p.id} className="overflow-hidden rounded-2xl bg-white/[.05]">
   {/* eslint-disable-next-line @next/next/no-img-element */}<img src={url(p.path)} alt={p.caption||p.registration||'Foto de spotter'} loading="lazy" className="aspect-[4/3] w-full object-cover"/>
   <figcaption className="p-3 text-xs text-white/60"><p className="text-white">{p.caption||p.registration||'—'}</p><p>{[p.registration,p.airport,p.author&&`@${p.author}`].filter(Boolean).join(' · ')}</p>
    <div className="mt-2 flex gap-3">{uid===p.user_id?<button onClick={()=>del(p)} className="underline">Apagar</button>:<button onClick={()=>report(p.id)} className="underline">Denunciar</button>}</div></figcaption></figure>)}</div>
  {!photos.length&&<p className="py-8 text-sm text-white/40">Ainda não há fotos.</p>}</section>
}
