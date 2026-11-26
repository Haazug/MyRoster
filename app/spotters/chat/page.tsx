'use client'
import {Suspense,useCallback,useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {useSearchParams} from 'next/navigation'
import {Send} from 'lucide-react'
import {supabase} from '@/lib/supabase'
import {ensureProfile,profilesById,type SProfile} from '@/lib/spotter-social'
import SpotterAvatar from '@/components/SpotterAvatar'
import ReportSheet from '@/components/ReportSheet'
type Msg={id:string;sender:string;recipient:string;body:string;created_at:string;read:boolean}
function Chat(){
 const withId=useSearchParams().get('with')
 const [uid,setUid]=useState<string|null>(null),[ready,setReady]=useState(false),[msgs,setMsgs]=useState<Msg[]>([]),[names,setNames]=useState<Record<string,SProfile>>({}),[text,setText]=useState(''),[err,setErr]=useState(''),[rep,setRep]=useState(false)
 const end=useRef<HTMLDivElement>(null)
 useEffect(()=>{ensureProfile().then(r=>{setUid(r.uid);setReady(true)})},[])
 const load=useCallback(async()=>{if(!uid)return
  if(withId){const {data}=await supabase.from('spotter_messages').select('*').or(`and(sender.eq.${uid},recipient.eq.${withId}),and(sender.eq.${withId},recipient.eq.${uid})`).order('created_at').limit(200)
   setMsgs((data as Msg[])||[]);profilesById([withId]).then(n=>setNames(o=>({...o,...n})))
   await supabase.from('spotter_messages').update({read:true}).eq('recipient',uid).eq('sender',withId).eq('read',false)
  }else{const {data}=await supabase.from('spotter_messages').select('*').or(`sender.eq.${uid},recipient.eq.${uid}`).order('created_at',{ascending:false}).limit(300)
   const list=(data as Msg[])||[];setMsgs(list);profilesById(list.map(m=>m.sender===uid?m.recipient:m.sender)).then(n=>setNames(o=>({...o,...n})))}
 },[uid,withId])
 useEffect(()=>{load()},[load])
 useEffect(()=>{if(!uid)return;const ch=supabase.channel('chat-page-'+uid).on('postgres_changes',{event:'INSERT',schema:'public',table:'spotter_messages',filter:`recipient=eq.${uid}`},()=>load()).subscribe();const poll=setInterval(load,8000);return()=>{clearInterval(poll);supabase.removeChannel(ch)}},[uid,load])
 useEffect(()=>{end.current?.scrollIntoView({behavior:'smooth'})},[msgs.length,withId])
 const send=async()=>{const body=text.trim();if(!uid||!withId||!body)return;setErr('');setText('')
  const {error}=await supabase.from('spotter_messages').insert({sender:uid,recipient:withId,body:body.slice(0,1000)})
  if(error)setErr('Este spotter não aceita mensagens tuas (definições de chat ou bloqueio).');load()}
 const block=async()=>{if(!uid||!withId||!confirm('Bloquear este spotter? Deixa de poder enviar-te mensagens.'))return;await supabase.from('spotter_blocks').insert({blocker:uid,blocked:withId});setErr('Bloqueado.')}
 const report=async(reason:string)=>{if(!uid||!withId)return;const excerpt=msgs.filter(m=>m.sender===withId).slice(-5).map(m=>m.body).join('\n---\n');const {error}=await supabase.from('spotter_user_reports').insert({reporter:uid,reported:withId,reason,excerpt});setErr(error?error.message:'Denúncia enviada. Obrigado.')}
 if(!ready)return <section className="p-8 text-sm text-white/40">A carregar…</section>
 if(!uid)return <section className="mx-auto max-w-xl p-8"><p className="text-white/60">Inicia sessão no <Link className="underline" href="/profile">perfil</Link> para usar o chat.</p></section>
 if(withId){const other=names[withId]
  return <section className="mx-auto flex min-h-screen w-full max-w-xl flex-col p-5 pb-40 sm:p-8">
   <div className="flex items-center gap-3"><Link href="/spotters/chat" className="text-sm text-white/50">←</Link><SpotterAvatar url={other?.avatar_url} name={other?.username} size={36}/>{other&&<Link href={`/spotters/u/${other.username}`} className="font-medium">@{other.username}</Link>}<span className="ml-auto flex gap-3 text-xs text-white/40"><button onClick={()=>setRep(true)} className="underline">Denunciar</button><button onClick={block} className="underline">Bloquear</button></span></div>
   <div className="mt-5 flex-1 space-y-2">{msgs.map(m=><div key={m.id} className={`flex ${m.sender===uid?'justify-end':'justify-start'}`}><p className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-sm ${m.sender===uid?'bg-[#1f88ff] text-white':'bg-white/10'}`}>{m.body}</p></div>)}<div ref={end}/></div>
   {err&&<p className="mt-2 text-sm text-amber-200">{err}</p>}
   <form onSubmit={e=>{e.preventDefault();send()}} className="sticky bottom-24 mt-3 flex gap-2"><input value={text} onChange={e=>setText(e.target.value)} maxLength={1000} placeholder="Mensagem" className="min-w-0 flex-1 px-4 py-3"/><button aria-label="Enviar" className="flex size-12 items-center justify-center rounded-full bg-white text-black"><Send className="size-4"/></button></form>
   {rep&&<ReportSheet title="Denunciar spotter" onSubmit={report} onClose={()=>setRep(false)}/>}
  </section>}
 const convs=new Map<string,{last:Msg;unread:number}>()
 for(const m of msgs){const o=m.sender===uid?m.recipient:m.sender;const c=convs.get(o);if(!c)convs.set(o,{last:m,unread:m.recipient===uid&&!m.read?1:0});else if(m.recipient===uid&&!m.read)c.unread++}
 return <section className="mx-auto min-h-screen w-full max-w-xl p-5 pb-40 sm:p-8">
  <h1 className="text-3xl font-semibold">Mensagens</h1>
  <Link href="/spotters/search" className="mt-4 inline-block text-sm text-[#55a7ff]">Procurar spotters</Link>
  <div className="mt-4">{[...convs.entries()].map(([o,c])=><Link key={o} href={`/spotters/chat?with=${o}`} className="flex items-center gap-3 border-b border-white/[.06] py-3">
   <SpotterAvatar url={names[o]?.avatar_url} name={names[o]?.username}/>
   <div className="min-w-0 flex-1"><p className="truncate font-medium">@{names[o]?.username||'spotter'}</p><p className="truncate text-xs text-white/45">{c.last.sender===uid?'Tu: ':''}{c.last.body}</p></div>
   {c.unread>0&&<span className="rounded-full bg-[#1f88ff] px-2 py-0.5 text-xs">{c.unread}</span>}</Link>)}</div>
  {!convs.size&&<p className="py-10 text-center text-sm text-white/40">Sem conversas. Procura um spotter e envia a primeira mensagem.</p>}
 </section>
}
export default function ChatPage(){return <Suspense fallback={null}><Chat/></Suspense>}
