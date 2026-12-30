import { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { decode, type View } from './SeisView'

export type Scene = { shot: number; rec: number[]; x: number[]; h: number[]; horizons: { name: string; z: number[]; v: number }[]; v1: number; v2: number; gather: View }

/** Animasi akuisisi: muka gelombang merambat, geofon menyala, rekaman terisi sesuai waktu. */
export default function Acquisition({ s }: { s: Scene }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [w, setW] = useState(800)
  const [t, setT] = useState(0)
  const [play, setPlay] = useState(true)
  const T = (s.gather.nt - 1) * s.gather.dt
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.floor(e.contentRect.width))))
    ro.observe(ref.current!.parentElement!)
    return () => ro.disconnect()
  }, [])
  useEffect(() => { setT(0); setPlay(true) }, [s])
  useEffect(() => {
    if (!play) return
    let last = performance.now(), id = 0
    const step = (now: number) => {
      const dt = Math.min(now - last, 100) / 1000
      last = now
      setT((v) => (v >= T ? 0 : Math.min(T, v + dt * 0.1))) // 10× lebih lambat
      id = requestAnimationFrame(step)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [play, T])

  const H = 640, top = 34, secH = 300, recTop = 380, recH = 230, mL = 46, mR = 8
  useEffect(() => {
    const cv = ref.current!, dpr = window.devicePixelRatio || 1
    cv.width = w * dpr; cv.height = H * dpr
    const g = cv.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    const xa = s.x[0], xb = s.x[s.x.length - 1], zmax = 560
    const X = (x: number) => mL + ((x - xa) / (xb - xa)) * (w - mL - mR)
    const Z = (z: number) => top + (z / zmax) * secH
    const at = (a: number[], x: number) => { const i = Math.max(0, Math.min(a.length - 2, Math.floor((x - xa) / 10))); return a[i] + (a[i + 1] - a[i]) * ((x - s.x[i]) / 10) }
    g.fillStyle = '#eef6fa'; g.fillRect(0, 0, w, H)
    // lapisan
    const layer = (zs: number[], fill: string) => { g.beginPath(); g.moveTo(X(xa), Z(zs[0])); s.x.forEach((x, i) => g.lineTo(X(x), Z(zs[i]))); g.lineTo(X(xb), Z(zmax)); g.lineTo(X(xa), Z(zmax)); g.fillStyle = fill; g.fill() }
    g.fillStyle = '#f1d9a0'; g.fillRect(mL, top, w - mL - mR, secH)
    layer(s.h, '#dea876')
    ;['#aebd8b', '#8f9bb8', '#c9a3a0'].forEach((c, k) => s.horizons[k] && layer(s.horizons[k].z, c))
    g.font = '11px system-ui'; g.textAlign = 'left'; g.fillStyle = '#2b2416'
    g.fillText(`Lapisan lapuk (V ≈ ${s.v1} m/s)`, mL + 4, Z(0) + 13)
    s.horizons.forEach((hz, k) => g.fillText(hz.name, mL + 4, Z(hz.z[0]) + 13 + k * 0))
    g.textAlign = 'right'; g.fillStyle = '#2f475a'
    for (let z = 0; z <= zmax; z += 100) g.fillText(`${z} m`, mL - 4, Z(z) + 4)
    // muka gelombang dan sinar
    g.save(); g.beginPath(); g.rect(mL, top, w - mL - mR, secH); g.clip()
    const sx = X(s.shot), sy = Z(0), v = 1900, kx = (w - mL - mR) / (xb - xa), kz = secH / zmax
    ;[0, 0.012, 0.024].forEach((lag, i) => {
      const r = v * Math.max(0, t - lag)
      if (r > 0) { g.beginPath(); g.ellipse(sx, sy, r * kx, r * kz, 0, 0, Math.PI); g.strokeStyle = `rgba(31,100,173,${0.9 - i * 0.3})`; g.lineWidth = 2; g.stroke() }
    })
    s.horizons.forEach((hz, k) => {
      for (let c = 3; c < s.rec.length; c += 8) {
        const xr = s.rec[c], xm = (s.shot + xr) / 2, z = at(hz.z, xm)
        const total = Math.hypot((xr - s.shot) / 2, z) * 2 / hz.v
        if (t <= 0 || t > total + 0.05) continue
        const f = Math.min(1, t / total)
        g.beginPath(); g.moveTo(sx, sy)
        if (f <= 0.5) g.lineTo(X(s.shot + (xm - s.shot) * f * 2), Z(z * f * 2))
        else { g.lineTo(X(xm), Z(z)); g.lineTo(X(xm + (xr - xm) * (f - 0.5) * 2), Z(z * (1 - (f - 0.5) * 2))) }
        g.strokeStyle = ['#0a6a73', '#5b3f8c', '#bd3a29'][k]; g.lineWidth = 1; g.globalAlpha = f < 1 ? 0.95 : 0.25; g.stroke(); g.globalAlpha = 1
      }
    })
    g.restore()
    // sumber dan geofon
    s.rec.forEach((x) => {
      const hit = t >= Math.min(Math.abs(x - s.shot) / s.v1, Math.abs(x - s.shot) / s.v2 + 0.044)
      g.fillStyle = hit ? '#bd3a29' : '#566d7d'
      g.beginPath(); g.moveTo(X(x) - 3, top - 8); g.lineTo(X(x) + 3, top - 8); g.lineTo(X(x), top); g.fill()
    })
    g.fillStyle = '#ef4444'; g.beginPath(); g.arc(sx, top - 14, 6, 0, 7); g.fill()
    g.fillStyle = '#122b3c'; g.textAlign = 'center'; g.fillText('Sumber', sx, 12)
    // rekaman
    g.fillStyle = '#fff'; g.fillRect(mL, recTop, w - mL - mR, recH)
    const d = decode(s.gather.data), nt = s.gather.nt, shown = Math.floor(t / s.gather.dt)
    const Yt = (j: number) => recTop + (j / (nt - 1)) * recH
    const amp = 10 * kx * 1.2
    g.strokeStyle = '#111'; g.fillStyle = '#111'; g.lineWidth = 0.6
    s.rec.forEach((x, i) => {
      const base = X(x), px = (j: number) => base + Math.max(-1, Math.min(1, d[i * nt + j] / 127)) * amp
      g.beginPath(); g.moveTo(base, Yt(0))
      for (let j = 0; j <= shown && j < nt; j++) g.lineTo(Math.max(px(j), base), Yt(j))
      g.lineTo(base, Yt(Math.min(shown, nt - 1))); g.fill()
      g.beginPath(); for (let j = 0; j <= shown && j < nt; j++) g.lineTo(px(j), Yt(j)); g.stroke()
    })
    g.strokeStyle = '#ef4444'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(mL, Yt(shown)); g.lineTo(w - mR, Yt(shown)); g.stroke()
    g.fillStyle = '#2f475a'; g.textAlign = 'right'
    for (let k = 0; k <= 4; k++) g.fillText(`${Math.round((T * 1000 * k) / 4)}`, mL - 5, recTop + (recH * k) / 4 + 4)
    g.textAlign = 'left'; g.fillText('Rekaman di geofon (waktu dalam ms)', mL, recTop - 8)
    g.textAlign = 'center'
    for (let x = 0; x <= 1200; x += 300) g.fillText(`${x} m`, X(x), H - 12)
  }, [s, t, w, T])

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <button className="btn" onClick={() => setPlay(!play)}>{play ? <Pause size={15} /> : <Play size={15} />}{play ? 'Jeda' : 'Putar'}</button>
        <button className="btn2" onClick={() => { setT(0); setPlay(true) }}><RotateCcw size={14} />Ulang</button>
        <input type="range" aria-label="Waktu rekaman" className="flex-1 min-w-32" min={0} max={T} step={0.004} value={t} onChange={(e) => { setPlay(false); setT(+e.target.value) }} />
        <span className="text-sm tabular-nums w-16">{Math.round(t * 1000)} ms</span>
      </div>
      <div className="min-w-0 overflow-hidden rounded-lg"><canvas ref={ref} style={{ width: w, height: H, display: 'block' }} role="img" aria-label="Animasi akuisisi seismik" /></div>
      <p className="text-xs text-muted mt-1">Diperlambat 10×. Muka gelombang dan sinar pada penampang adalah ilustrasi skematik; rekaman di bawahnya adalah data hasil pemodelan.</p>
    </div>
  )
}
