'use client'
import {useEffect,useState} from 'react'
import {APP_VERSION} from '@/lib/release'
type Plat='ios'|'android'|'mac'|'pc'
const STEPS:Record<Plat,string[]>={
 ios:['Abre esta página no Safari.','Toca em Partilhar (quadrado com seta).','Escolhe «Adicionar ao ecrã principal».','Confirma em «Adicionar».'],
 android:['Abre esta página no Chrome.','Toca nos três pontos (⋮).','Escolhe «Instalar app» ou «Adicionar ao ecrã principal».','Confirma.'],
 mac:['Safari: Ficheiro → «Adicionar ao Dock».','Chrome/Edge: ícone de instalar na barra de endereço.','Confirma.'],
 pc:['Chrome/Edge: clica no ícone de instalar na barra de endereço.','Ou menu ⋮ → «Instalar MyRoster».','Confirma.']}
const NEWS=['Relógio mundial em ecrã inteiro no voo em curso','Voos ao vivo com mais fontes de dados','Modo repouso após 5 minutos','Spotters: partilha as tuas fotos','Tema claro/escuro e layout para PC, tablet e telemóvel']
function detect():Plat{const u=navigator.userAgent;if(/iPhone|iPad|iPod/.test(u)||(/Mac/.test(u)&&navigator.maxTouchPoints>1))return'ios';if(/Android/.test(u))return'android';if(/Mac/.test(u))return'mac';return'pc'}
export default function OnboardingPopups(){
 const [step,setStep]=useState<'none'|'news'|'install'>('none'),[plat,setPlat]=useState<Plat>('pc')
 const kNews=`myroster.news.${APP_VERSION}`,kInst='myroster.install.seen'
 useEffect(()=>{try{
  setPlat(detect())
  const standalone=window.matchMedia('(display-mode: standalone)').matches||(navigator as any).standalone
  const first=!localStorage.getItem(kInst)&&!standalone
  if(first)setStep('install');else if(!localStorage.getItem(kNews))setStep('news')
 }catch{}},[]) // eslint-disable-line
 const next=()=>{try{if(step==='install'){localStorage.setItem(kInst,'1');setStep(localStorage.getItem(kNews)?'none':'news')}else{localStorage.setItem(kNews,'1');setStep('none')}}catch{setStep('none')}}
 if(step==='none')return null
 return <div className="fixed inset-0 z-[95] flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true">
  <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#111217] p-6 text-white">
   {step==='news'?<><h2 className="text-xl font-semibold">Novidades da {APP_VERSION}</h2><ul className="mt-4 space-y-2 text-sm text-white/70">{NEWS.map(n=><li key={n}>• {n}</li>)}</ul></>
   :<><h2 className="text-xl font-semibold">Adicionar ao ecrã principal</h2><div className="mt-3 flex gap-1.5 text-xs">{(['ios','android','mac','pc'] as Plat[]).map(p=><button key={p} onClick={()=>setPlat(p)} className={`rounded-full px-3 py-1.5 ${plat===p?'bg-white text-black':'bg-white/10 text-white/70'}`}>{p==='ios'?'iPhone/iPad':p==='android'?'Android':p==='mac'?'Mac':'PC'}</button>)}</div>
    <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-white/70">{STEPS[plat].map(x=><li key={x}>{x}</li>)}</ol></>}
   <button onClick={next} className="mt-6 min-h-11 w-full rounded-full bg-white text-sm font-medium text-black">{step==='install'?'Entendido':'Continuar'}</button>
  </div></div>
}
