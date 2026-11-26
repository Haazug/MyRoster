'use client'
import { useEffect, useRef, useState } from 'react'
import { useT, useLang } from '@/lib/i18n'
import { subsolarPoint, sunAltitude, nightShade } from '@/lib/solar'
import { Navigation } from 'lucide-react'

type Point = { iata?: string; lat: number; lon: number }
const W = 1440
const H = 720
const px = (lon: number) => ((lon + 180) / 360) * W
const py = (lat: number) => ((90 - lat) / 180) * H

function greatCircle(a: Point, b: Point, steps = 96) {
  const r = Math.PI / 180
  const vec = (p: Point) => [Math.cos(p.lat * r) * Math.cos(p.lon * r), Math.cos(p.lat * r) * Math.sin(p.lon * r), Math.sin(p.lat * r)]
  const A = vec(a)
  const B = vec(b)
  const om = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])))
  const s = Math.sin(om)
  const out: [number, number][] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const k1 = s > 1e-6 ? Math.sin((1 - t) * om) / s : 1 - t
    const k2 = s > 1e-6 ? Math.sin(t * om) / s : t
    const v = [k1 * A[0] + k2 * B[0], k1 * A[1] + k2 * B[1], k1 * A[2] + k2 * B[2]]
    out.push([Math.atan2(v[2], Math.hypot(v[0], v[1])) / r, Math.atan2(v[1], v[0]) / r])
  }
  return out
}

function draw(canvas: HTMLCanvasElement, img: HTMLImageElement, when: Date, from: Point | null, to: Point | null, here: Point | null) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, W, H)
  ctx.drawImage(img, 0, 0, W, H)
  const sub = subsolarPoint(when)
  const small = document.createElement('canvas')
  small.width = 360
  small.height = 180
  const sctx = small.getContext('2d')
  if (sctx) {
    const data = sctx.createImageData(360, 180)
    for (let j = 0; j < 180; j++) {
      for (let i = 0; i < 360; i++) {
        const k = (j * 360 + i) * 4
        data.data[k] = 3
        data.data[k + 1] = 8
        data.data[k + 2] = 20
        data.data[k + 3] = Math.round(nightShade(sunAltitude(90 - (j + 0.5), i + 0.5 - 180, sub)) * 200)
      }
    }
    sctx.putImageData(data, 0, 0)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(small, 0, 0, W, H)
  }
  if (from && to) {
    const pts = greatCircle(from, to)
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'
    ctx.beginPath()
    pts.forEach(([lat, lon], i) => {
      const x = px(lon)
      const y = py(lat)
      if (i === 0 || Math.abs(x - px(pts[i - 1][1])) > W / 2) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()
  }
  for (const p of [from, to, here]) {
    if (!p) continue
    const x = px(p.lon)
    const y = py(p.lat)
    ctx.beginPath()
    ctx.arc(x, y, 10, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.28)'
    ctx.fill()
    ctx.beginPath()
    ctx.arc(x, y, 4.5, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'
    ctx.stroke()
  }
  if (here) {
    ctx.beginPath()
    ctx.arc(px(here.lon), py(here.lat), 14, 0, Math.PI * 2)
    ctx.lineWidth = 3
    ctx.strokeStyle = '#facc15'
    ctx.stroke()
  }
}

const IATA = /^[A-Z]{3}$/

export default function WorldClock() {
  const t = useT()
  const lang = useLang((s) => s.lang)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const [now, setNow] = useState(() => new Date())
  const [ready, setReady] = useState(false)
  const [fromCode, setFromCode] = useState('')
  const [toCode, setToCode] = useState('')
  const [from, setFrom] = useState<Point | null>(null)
  const [to, setTo] = useState<Point | null>(null)
  const [here, setHere] = useState<Point | null>(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    let f = (q.get('from') || '').toUpperCase()
    let d = (q.get('to') || '').toUpperCase()
    if (!f || !d) {
      try {
        const p = JSON.parse(localStorage.getItem('myroster.activePlan') || 'null')
        f = String(p?.orig || p?.from || '').toUpperCase()
        d = String(p?.dest || p?.to || '').toUpperCase()
      } catch {}
    }
    if (IATA.test(f) && IATA.test(d)) { setFromCode(f); setToCode(d) }
    try {
      const l = JSON.parse(localStorage.getItem('myroster.clock.here') || 'null')
      if (l && Number.isFinite(l.lat) && Number.isFinite(l.lon)) setHere({ lat: l.lat, lon: l.lon })
    } catch {}
  }, [])

  useEffect(() => {
    let live = true
    const find = async (code: string): Promise<Point | null> => {
      if (!IATA.test(code)) return null
      try {
        const r = await fetch(`/api/airport-search?q=${code}`)
        const a = await r.json()
        const m = Array.isArray(a) ? a.find((x: any) => x.iata === code) : null
        return m && Number.isFinite(m.lat) && Number.isFinite(m.lon) ? { iata: code, lat: m.lat, lon: m.lon } : null
      } catch { return null }
    }
    Promise.all([find(fromCode), find(toCode)]).then(([a, b]) => { if (live) { setFrom(a); setTo(b) } })
    return () => { live = false }
  }, [fromCode, toCode])

  useEffect(() => {
    const img = new Image()
    img.onload = () => { imgRef.current = img; setReady(true) }
    img.src = '/globe/earth-blue-marble.jpg'
  }, [])

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 5000)
    return () => clearInterval(id)
  }, [])

  const minute = Math.floor(now.getTime() / 60000)
  useEffect(() => {
    if (!ready || !canvasRef.current || !imgRef.current) return
    draw(canvasRef.current, imgRef.current, new Date(), from, to, here)
  }, [ready, minute, from, to, here])

  const locate = () => {
    setErr('')
    if (!navigator.geolocation) { setErr(t('clock.locateError')); return }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const l = { lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100 }
        setHere(l)
        try { localStorage.setItem('myroster.clock.here', JSON.stringify(l)) } catch {}
      },
      () => setErr(t('clock.locateError')),
      { maximumAge: 600000, timeout: 10000 },
    )
  }

  const locale = String(lang)
  const time = now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  const weekday = now.toLocaleDateString(locale, { weekday: 'long' })
  let city = ''
  try { city = (Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop() || '').replace(/_/g, ' ') } catch {}
  const input = 'min-h-11 w-24 rounded-xl border border-white/10 bg-white/5 px-3 text-sm uppercase text-white outline-none placeholder:normal-case placeholder:text-white/40 focus:border-[#1f88ff]'

  return (
    <div>
      <h1 className="text-3xl font-semibold">{t('clock.title')}</h1>
      <div className="keep-dark relative mt-5 h-[min(68dvh,52rem)] min-h-[18rem] overflow-hidden rounded-3xl bg-[#05080f] ring-1 ring-white/10">
        <canvas ref={canvasRef} width={W} height={H} role="img" aria-label={t('clock.mapAlt')} className="h-full w-full object-cover" />
        {!ready && <div aria-hidden="true" className="absolute inset-0 bg-white/[.06] motion-safe:animate-pulse" />}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="absolute bottom-4 left-5">
          <p className="text-6xl font-light tabular-nums tracking-tight text-white sm:text-8xl">{time}</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm capitalize text-white/70"><Navigation aria-hidden="true" className="size-3 fill-current" />{[city, weekday].filter(Boolean).join(' · ')}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input className={input} maxLength={3} placeholder={t('ph.from')} aria-label={t('ph.from')} value={fromCode} onChange={(e) => setFromCode(e.target.value.toUpperCase())} />
        <input className={input} maxLength={3} placeholder={t('ph.to')} aria-label={t('ph.to')} value={toCode} onChange={(e) => setToCode(e.target.value.toUpperCase())} />
        <button type="button" onClick={locate} className="min-h-11 rounded-xl border border-white/15 px-4 text-sm text-white/80">{t('clock.locate')}</button>
      </div>
      {err && <p className="mt-2 text-xs text-red-300">{err}</p>}
    </div>
  )
}
