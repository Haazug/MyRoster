import {supabase} from '@/lib/supabase'
export type SProfile={user_id:string;username:string;name:string|null;avatar_url:string|null}
export type Settings={chat_who:'all'|'followers'|'none';profile_private:boolean}
export type FollowState='none'|'pending'|'following'
async function uploadAvatar(uid:string,src:string):Promise<string|null>{
 try{const blob=await (await fetch(src)).blob(),bmp=await createImageBitmap(blob),side=Math.min(bmp.width,bmp.height),c=document.createElement('canvas')
  c.width=c.height=256;c.getContext('2d')!.drawImage(bmp,(bmp.width-side)/2,(bmp.height-side)/2,side,side,0,0,256,256)
  const out:Blob=await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('x')),'image/jpeg',0.85))
  const path=`${uid}/avatar.jpg`,up=await supabase.storage.from('spotter-avatars').upload(path,out,{upsert:true,contentType:'image/jpeg'});if(up.error)return null
  return supabase.storage.from('spotter-avatars').getPublicUrl(path).data.publicUrl+`?v=${Date.now()}`}catch{return null}
}
// Cria/atualiza o perfil de spotter a partir do perfil local (username, nome, foto).
export async function ensureProfile():Promise<{uid:string|null;username:string|null}>{
 const {data}=await supabase.auth.getUser();const uid=data.user?.id||null
 if(!uid)return{uid:null,username:null}
 let p:any={};try{p=JSON.parse(localStorage.getItem('myroster.profile')||'{}')}catch{}
 const username=String(p.username||'').trim().toLowerCase()||null
 if(!username)return{uid,username:null}
 const row:any={user_id:uid,username,name:p.name||null,updated_at:new Date().toISOString()}
 const av=typeof p.avatar==='string'?p.avatar:''
 if(av){const mark=uid+':'+av.length+':'+av.slice(-40)
  if(av.startsWith('http'))row.avatar_url=av
  else if(localStorage.getItem('myroster.spotterAvatar')!==mark){const u=await uploadAvatar(uid,av);if(u){row.avatar_url=u;localStorage.setItem('myroster.spotterAvatar',mark)}}}
 await supabase.from('spotter_profiles').upsert(row,{onConflict:'user_id'})
 return{uid,username}
}
export async function loadRelations(uid:string){
 const [a,b,c]=await Promise.all([
  supabase.from('spotter_follows').select('followed').eq('follower',uid).eq('status','accepted'),
  supabase.from('spotter_follows').select('followed').eq('follower',uid).eq('status','pending'),
  supabase.from('spotter_follows').select('follower').eq('followed',uid).eq('status','accepted')])
 return{following:(a.data||[]).map((x:any)=>x.followed as string),pending:(b.data||[]).map((x:any)=>x.followed as string),followers:(c.data||[]).map((x:any)=>x.follower as string)}
}
// devolve o novo estado
export async function toggleFollow(uid:string,target:string,state:FollowState):Promise<FollowState>{
 if(state!=='none'){await supabase.from('spotter_follows').delete().match({follower:uid,followed:target});return'none'}
 const {data}=await supabase.from('spotter_follows').insert({follower:uid,followed:target}).select('status').single()
 return data?.status==='pending'?'pending':'following'
}
export const followState=(r:{following:string[];pending:string[]},u:string):FollowState=>r.following.includes(u)?'following':r.pending.includes(u)?'pending':'none'
export async function getSettings(uid:string):Promise<Settings>{
 const {data}=await supabase.from('spotter_settings').select('chat_who,profile_private').eq('user_id',uid).maybeSingle()
 return{chat_who:(data?.chat_who as Settings['chat_who'])||'all',profile_private:!!data?.profile_private}
}
export async function profilesById(ids:string[]):Promise<Record<string,SProfile>>{
 const need=[...new Set(ids)].filter(Boolean);if(!need.length)return{}
 const {data}=await supabase.from('spotter_profiles').select('user_id,username,name,avatar_url').in('user_id',need)
 return Object.fromEntries((data||[]).map((p:any)=>[p.user_id,p]))
}
export const REPORT_REASONS=['Foto que não é do autor / direitos de autor','Conteúdo inadequado','Spam ou assédio','Outro motivo']
