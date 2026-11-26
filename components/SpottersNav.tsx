'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {Home,Image as ImageIcon,Users,Send,Bell,Settings} from 'lucide-react'
import {supabase} from '@/lib/supabase'
const NOTE:Record<string,string>={like:'Gostaram da tua foto',comment:'Comentaram a tua foto',follow:'Tens um novo seguidor',follow_request:'Pedido para te seguir',follow_accept:'Aceitaram o teu pedido'}
const items=[['/','MyRoster',Home],['/spotters','Feed',ImageIcon],['/spotters/following','A seguir',Users],['/spotters/chat','Mensagens',Send],['/spotters/notifications','Avisos',Bell],['/spotters/settings','Definições',Settings]] as const
export default function SpottersNav(){
 const path=usePathname()||'',on=path.startsWith('/spotters'),pathRef=useRef(path);pathRef.current=path
 const [uid,setUid]=useState<string|null>(null),[msgs,setMsgs]=useState(0),[notes,setNotes]=useState(0),[banner,setBanner]=useState<{text:string;href:string}|null>(null)
 useEffect(()=>{supabase.auth.getUser().then(({data})=>setUid(data.user?.id||null)).catch(()=>{});const {data:sub}=supabase.auth.onAuthStateChange((_e,s)=>setUid(s?.user?.id||null));return()=>sub.subscription.unsubscribe()},[])
 const refresh=useCallback(async()=>{if(!uid)return
  const [a,b]=await Promise.all([supabase.from('spotter_messages').select('id',{count:'exact',head:true}).eq('recipient',uid).eq('read',false),supabase.from('spotter_notifications').select('id',{count:'exact',head:true}).eq('user_id',uid).eq('read',false)])
  setMsgs(a.count||0);setNotes(b.count||0)},[uid])
 useEffect(()=>{refresh()},[path,refresh])
 useEffect(()=>{if(!uid)return
  const show=(text:string,href:string)=>{setBanner({text,href});setTimeout(()=>setBanner(null),5000);try{if(document.hidden&&'Notification' in window&&Notification.permission==='granted')new Notification('MyRoster Spotters',{body:text})}catch{}}
  const ch=supabase.channel('spotters-live-'+uid)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'spotter_messages',filter:`recipient=eq.${uid}`},(p:any)=>{refresh();if(!pathRef.current.startsWith('/spotters/chat'))show('Nova mensagem: '+String(p.new?.body||'').slice(0,60),'/spotters/chat?with='+p.new?.sender)})
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'spotter_notifications',filter:`user_id=eq.${uid}`},(p:any)=>{refresh();if(!pathRef.current.startsWith('/spotters/notifications'))show(NOTE[p.new?.kind]||'Nova notificação','/spotters/notifications')})
   .subscribe()
  const poll=setInterval(refresh,30000);return()=>{clearInterval(poll);supabase.removeChannel(ch)}},[uid,refresh])
 return <>
  {banner&&<Link href={banner.href} onClick={()=>setBanner(null)} className="fixed left-1/2 top-3 z-[96] w-[min(24rem,calc(100%-1.5rem))] -translate-x-1/2 rounded-2xl bg-[#1f88ff] px-4 py-3 text-sm text-white shadow-xl">{banner.text}</Link>}
  {on&&<nav data-spotters-nav aria-label="Spotters" className="fixed bottom-3 left-1/2 z-40 grid w-[min(34rem,calc(100%-1.5rem))] -translate-x-1/2 grid-cols-6 rounded-2xl border border-white/10 bg-black/90 px-1 pt-1 backdrop-blur-xl" style={{paddingBottom:'max(5px, env(safe-area-inset-bottom))'}}>
   {items.map(([href,label,Icon])=>{const active=href==='/'?false:href==='/spotters'?path==='/spotters'||path.startsWith('/spotters/u/')||path.startsWith('/spotters/search'):path.startsWith(href);const n=href.endsWith('/chat')?msgs:href.endsWith('/notifications')?notes:0
    return <Link key={href} href={href} aria-label={label} aria-current={active?'page':undefined} className={`relative flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 text-center text-[10px] ${active?'bg-white/[.08] text-white':'text-white/45'}`}><Icon className="size-[18px]"/><span className="truncate leading-tight">{label}</span>{n>0&&<span className="absolute right-2 top-1 min-w-4 rounded-full bg-[#1f88ff] px-1 text-center text-[9px] text-white">{n>9?'9+':n}</span>}</Link>})}
  </nav>}
 </>
}
