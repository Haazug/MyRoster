import {NextResponse} from 'next/server'
import {cronAuthorized,pushAdmin,dispatchPush} from '@/lib/push-server'
import {cleanEnv} from '@/lib/push-env'
export const runtime='nodejs'
export const maxDuration=120
export const dynamic='force-dynamic'
export async function GET(request:Request){
 if(!cronAuthorized(request)){
  const sent=(request.headers.get('authorization')||'').replace(/^Bearer /,'').length
  console.warn('[push] 401 cron token',JSON.stringify({sent,expected:cleanEnv(process.env.PUSH_CRON_SECRET).length}))
  return NextResponse.json({error:'unauthorized'},{status:401})
 }
 try{return NextResponse.json(await dispatchPush(pushAdmin()),{headers:{'Cache-Control':'no-store'}})}
 catch(error){
  console.error('[push] dispatch failed:',error instanceof Error?error.message:'unknown')
  return NextResponse.json({error:'Push dispatch unavailable'},{status:503})
 }
}
export const POST=GET
