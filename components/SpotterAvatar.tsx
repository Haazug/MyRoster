/* eslint-disable @next/next/no-img-element */
export default function SpotterAvatar({url,name,size=44}:{url?:string|null;name?:string|null;size?:number}){
 const s={width:size,height:size}
 return url?<img src={url} alt="" style={s} className="shrink-0 rounded-full object-cover"/>:<div style={s} className="flex shrink-0 items-center justify-center rounded-full bg-white/10 text-sm uppercase">{(name||'?')[0]}</div>
}
