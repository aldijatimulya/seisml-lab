/** Simulasi dan gambar kecil untuk Learning Center. Semua dihitung langsung di browser. */
import { useEffect, useState, type ReactNode } from 'react'

const W = 600
const C = { a: '#0a7c82', b: '#b96f06', c: '#1f64ad', d: '#bd3a29', m: '#62798a', g: '#d3e0de' }
const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
const path = (pts: [number, number][]) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')
const seq = (n: number, a: number, b: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1))
const ricker = (t: number, f: number) => { const a = (Math.PI * f * t) ** 2; return (1 - 2 * a) * Math.exp(-a) }

function Box({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <figure className="my-4 rounded-lg border border-line bg-white p-3">
      <figcaption className="text-sm font-semibold text-brand mb-2">{title}</figcaption>
      {children}
      {note && <p className="mt-2 text-xs text-muted">{note}</p>}
    </figure>
  )
}
const Svg = ({ h, label, children }: { h: number; label: string; children: ReactNode }) =>
  <svg viewBox={`0 0 ${W} ${h}`} className="w-full h-auto" role="img" aria-label={label} fontSize="12">{children}</svg>
const Txt = ({ x, y, children, c = '#2f475a', a = 'start' }: { x: number; y: number; children: ReactNode; c?: string; a?: 'start' | 'middle' | 'end' }) =>
  <text x={x} y={y} fill={c} textAnchor={a}>{children}</text>

function Slider({ label, v, set, min, max, step = 1, unit = '' }: { label: string; v: number; set: (n: number) => void; min: number; max: number; step?: number; unit?: string }) {
  return (
    <label className="flex items-center gap-2 text-xs text-body">
      <span className="w-36 shrink-0">{label}</span>
      <input type="range" className="flex-1 min-w-0" min={min} max={max} step={step} value={v} onChange={(e) => set(+e.target.value)} />
      <span className="w-20 text-right tabular-nums">{v} {unit}</span>
    </label>
  )
}
function useClock(speed = 1) {
  const [t, setT] = useState(0)
  const [on, setOn] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (!on) return
    const id = setInterval(() => setT((v) => v + 0.05 * speed), 50)
    return () => clearInterval(id)
  }, [on, speed])
  return { t, on, toggle: () => setOn(!on) }
}

function Partikel() {
  const { t, on, toggle } = useClock()
  const wave = (i: number) => Math.sin(i * 0.42 - t * 4)
  return (
    <Box title="Simulasi: gerak partikel gelombang P dan S" note="Gelombangnya berjalan ke kanan, tetapi tiap titik hanya bergetar di sekitar posisi asalnya. Ikuti titik jingga.">
      <Svg h={230} label="Gerak partikel P dan S">
        <Txt x={8} y={16}>Gelombang P: getaran searah rambatan (rapat–renggang)</Txt>
        {Array.from({ length: 40 }, (_, i) => Array.from({ length: 5 }, (_, j) => <circle key={`${i}-${j}`} cx={20 + i * 14 + 8 * wave(i)} cy={30 + j * 12} r="2.6" fill={i === 12 ? C.b : C.a} />))}
        <Txt x={8} y={116}>Gelombang S: getaran tegak lurus rambatan (geser)</Txt>
        {Array.from({ length: 40 }, (_, i) => Array.from({ length: 5 }, (_, j) => <circle key={`${i}-${j}`} cx={20 + i * 14} cy={142 + j * 12 + 14 * wave(i)} r="2.6" fill={i === 12 ? C.b : C.c} />))}
        <Txt x={590} y={226} a="end" c={C.m}>arah rambat →</Txt>
      </Svg>
      <button className="btn2 !py-1" onClick={toggle}>{on ? 'Jeda' : 'Putar'}</button>
    </Box>
  )
}

function Snell() {
  const [v1, s1] = useState(1800), [v2, s2] = useState(2600), [a, sa] = useState(25)
  const i = (a * Math.PI) / 180, sinT = (v2 / v1) * Math.sin(i), ic = v2 > v1 ? (Math.asin(v1 / v2) * 180) / Math.PI : null
  const O = [300, 130], L = 110
  const tr = sinT <= 1 ? Math.asin(sinT) : null
  return (
    <Box title="Simulasi: hukum Snell (pantul, bias, sudut kritis)" note="Naikkan sudut datang sampai melewati sudut kritis: gelombang bias hilang dan seluruh energi dipantulkan.">
      <Svg h={260} label="Sinar datang, pantul, dan bias">
        <rect width={W} height="130" fill="#d5e8f1" /><rect y="130" width={W} height="130" fill="#f0dcc4" />
        <line x1="300" x2="300" y1="10" y2="250" stroke={C.m} strokeDasharray="4 4" />
        <path d={path([[O[0] - L * Math.sin(i), O[1] - L * Math.cos(i)], [O[0], O[1]]])} stroke={C.b} strokeWidth="3" />
        <path d={path([[O[0], O[1]], [O[0] + L * Math.sin(i), O[1] - L * Math.cos(i)]])} stroke={C.a} strokeWidth="3" />
        {tr !== null && <path d={path([[O[0], O[1]], [O[0] + L * Math.sin(tr), O[1] + L * Math.cos(tr)]])} stroke={C.d} strokeWidth="3" />}
        <Txt x={10} y={20}>Lapisan 1: V₁ = {v1} m/s</Txt><Txt x={10} y={250}>Lapisan 2: V₂ = {v2} m/s</Txt>
        <Txt x={590} y={20} a="end" c={C.b}>datang {a}°</Txt><Txt x={590} y={38} a="end" c={C.a}>pantul {a}°</Txt>
        <Txt x={590} y={250} a="end" c={C.d}>{tr === null ? 'pantulan total (tidak ada bias)' : `bias ${((tr * 180) / Math.PI).toFixed(1)}°`}</Txt>
        <Txt x={590} y={56} a="end">{ic ? `sudut kritis ${ic.toFixed(1)}°` : 'V₂ ≤ V₁: tidak ada sudut kritis'}</Txt>
      </Svg>
      <Slider label="Sudut datang" v={a} set={sa} min={0} max={80} unit="°" /><Slider label="V₁" v={v1} set={s1} min={400} max={4000} step={100} unit="m/s" /><Slider label="V₂" v={v2} set={s2} min={400} max={5000} step={100} unit="m/s" />
    </Box>
  )
}

function Impedansi() {
  const [z1, a] = useState(3.4), [z2, b] = useState(5.7)
  const R = (z2 - z1) / (z2 + z1)
  const pulse = (x0: number, amp: number, col: string) => <path d={path(seq(120, -0.06, 0.06).map((t) => [x0 + t * 900, 85 - 32 * amp * ricker(t, 30)]))} fill="none" stroke={col} strokeWidth="2.5" />
  return (
    <Box title="Simulasi: kontras impedansi menentukan kuat dan polaritas pantulan" note="Amplitudo tekanan. R positif: polaritas pantulan sama dengan gelombang datang. R negatif: terbalik. R = 0: batas tidak terlihat.">
      <Svg h={150} label="Gelombang datang, pantul, dan transmisi">
        <rect width="200" height="140" fill="#d5e8f1" /><rect x="200" width="200" height="140" fill="#d5e8f1" /><rect x="400" width="200" height="140" fill="#f0dcc4" />
        {pulse(100, 1, C.b)}{pulse(300, R, C.a)}{pulse(500, 1 + R, C.d)}
        <Txt x={100} y={18} a="middle">datang (1)</Txt><Txt x={300} y={18} a="middle">pantul R = {R.toFixed(2)}</Txt><Txt x={500} y={18} a="middle">diteruskan 1+R = {(1 + R).toFixed(2)}</Txt>
      </Svg>
      <Slider label="Z₁ (×10⁶)" v={z1} set={a} min={0.5} max={12} step={0.1} /><Slider label="Z₂ (×10⁶)" v={z2} set={b} min={0.5} max={12} step={0.1} />
    </Box>
  )
}

function Geometri() {
  const [s, set] = useState(0)
  const X = (x: number) => 40 + x * 4
  const shot = s * 10, geo = Array.from({ length: 8 }, (_, i) => shot + 10 + i * 10)
  return (
    <Box title="Simulasi: geometri tembakan dan titik tengah (CMP)" note="Titik tengah (kotak) terletak di tengah antara sumber dan geofon. Geser sumber: banyak titik tengah yang sama terekam lagi dari offset berbeda.">
      <Svg h={190} label="Geometri sumber dan geofon">
        <line x1="20" x2="580" y1="50" y2="50" stroke={C.m} /><line x1="20" x2="580" y1="150" y2="150" stroke={C.b} strokeWidth="2" />
        {geo.map((x) => <g key={x}>
          <path d={path([[X(shot), 50], [X((shot + x) / 2), 150], [X(x), 50]])} fill="none" stroke={C.a} strokeOpacity="0.45" />
          <path d={`M${X(x) - 5},40 h10 l-5,10z`} fill={C.c} /><rect x={X((shot + x) / 2) - 3} y="147" width="6" height="6" fill={C.a} />
        </g>)}
        <circle cx={X(shot)} cy="45" r="7" fill={C.d} />
        <Txt x={X(shot)} y={26} a="middle">sumber {shot} m</Txt><Txt x={590} y={26} a="end" c={C.c}>geofon tiap 10 m</Txt>
        <Txt x={20} y={175} c={C.b}>bidang pantul</Txt><Txt x={590} y={175} a="end">CMP: {(shot + 5)}–{shot + 40} m</Txt>
      </Svg>
      <Slider label="Geser sumber" v={s} set={set} min={0} max={5} unit="× 10 m" />
    </Box>
  )
}

function Aliasing() {
  const [f, a] = useState(40), [fs, b] = useState(250)
  const nyq = fs / 2, fa = Math.abs(f - fs * Math.round(f / fs)), T = 0.1
  const P = (t: number, fr: number): [number, number] => [10 + (t / T) * 580, 80 - 55 * Math.cos(2 * Math.PI * fr * t)]
  const n = Math.floor(T * fs) + 1
  return (
    <Box title="Simulasi: sampling dan aliasing" note="Bila frekuensi sinyal melewati frekuensi Nyquist, titik sampel membentuk gelombang palsu berfrekuensi lebih rendah (garis jingga).">
      <Svg h={160} label="Sinyal asli dan hasil sampling">
        <path d={path(seq(600, 0, T).map((t) => P(t, f)))} fill="none" stroke={C.a} strokeOpacity="0.6" />
        <path d={path(seq(400, 0, T).map((t) => P(t, fa)))} fill="none" stroke={C.b} strokeWidth="2" strokeDasharray={f > nyq ? '' : '2 6'} />
        {Array.from({ length: n }, (_, i) => { const [x, y] = P(i / fs, f); return <circle key={i} cx={x} cy={y} r="3.5" fill="#122b3c" /> })}
        <Txt x={10} y={154}>Nyquist = {nyq} Hz · terbaca sebagai {fa.toFixed(0)} Hz {f > nyq ? '→ ALIASING' : '→ benar'}</Txt>
      </Svg>
      <Slider label="Frekuensi sinyal" v={f} set={a} min={5} max={200} step={5} unit="Hz" /><Slider label="Frekuensi sampling" v={fs} set={b} min={50} max={500} step={10} unit="Hz" />
    </Box>
  )
}

/** Trace vertikal kecil dengan isian positif. */
function Trace({ x, v, label, col = '#1d3347', scale = 40 }: { x: number; v: number[]; label: string; col?: string; scale?: number }) {
  const Y = (i: number) => 28 + (i / (v.length - 1)) * 230
  const pts = v.map((a, i) => [x + Math.max(-1.6, Math.min(1.6, a)) * scale, Y(i)] as [number, number])
  return <g><line x1={x} x2={x} y1="28" y2="258" stroke={C.g} />
    <path d={path([[x, 28], ...pts.map(([px, py]) => [Math.max(px, x), py] as [number, number]), [x, 258]])} fill={col} fillOpacity="0.35" />
    <path d={path(pts)} fill="none" stroke={col} strokeWidth="1.5" /><Txt x={x} y={16} a="middle">{label}</Txt></g>
}

function Konvolusi() {
  const [f, a] = useState(30), [th, b] = useState(40), [nz, c] = useState(0)
  const dt = 0.002, N = 200
  const r = Array.from({ length: N }, () => 0)
  r[50] = 1; r[50 + Math.round(th / 1000 / dt)] += -0.8; r[160] = 0.6
  const w = Array.from({ length: 61 }, (_, i) => ricker((i - 30) * dt, f))
  const s = r.map((_, n) => w.reduce((sum, wk, k) => sum + wk * (r[n - k + 30] ?? 0), 0) + (nz / 100) * (rnd(n) - 0.5) * 2)
  return (
    <Box title="Simulasi: model konvolusi (reflektivitas ∗ wavelet = seismogram)" note="Kecilkan tebal lapisan: dua pantulan melebur menjadi satu (batas resolusi). Naikkan frekuensi: keduanya terpisah lagi.">
      <Svg h={265} label="Reflektivitas, wavelet, dan seismogram">
        <Trace x={100} v={r} label="reflektivitas r(t)" col={C.b} />
        <Trace x={300} v={Array.from({ length: N }, (_, i) => w[i - 70] ?? 0)} label="wavelet w(t)" col={C.c} />
        <Trace x={500} v={s} label="seismogram s(t)" col={C.a} />
        <Txt x={200} y={145} a="middle">∗</Txt><Txt x={400} y={145} a="middle">=</Txt>
      </Svg>
      <Slider label="Frekuensi wavelet" v={f} set={a} min={10} max={80} step={5} unit="Hz" /><Slider label="Tebal lapisan (TWT)" v={th} set={b} min={4} max={60} step={2} unit="ms" /><Slider label="Noise" v={nz} set={c} min={0} max={60} step={5} unit="%" />
    </Box>
  )
}

function Filter() {
  const [lo, a] = useState(20), [hi, b] = useState(70)
  const comps: [number, number, string][] = [[8, 1.0, 'ground roll 8 Hz'], [35, 0.6, 'pantulan 35 Hz'], [110, 0.35, 'noise 110 Hz']]
  const gain = (f: number) => 1 / Math.sqrt(1 + (lo / f) ** 8) / Math.sqrt(1 + (f / hi) ** 8)
  const t = seq(200, 0, 0.4)
  const env = (x: number) => Math.exp(-(((x - 0.2) / 0.05) ** 2))
  const sig = (filtered: boolean) => t.map((x) => comps.reduce((s, [f, amp], k) => s + amp * (filtered ? gain(f) : 1) * Math.sin(2 * Math.PI * f * x) * (k === 1 ? env(x) : 1), 0))
  return (
    <Box title="Simulasi: filter band-pass Butterworth (orde 4)" note="Atur batas pita sehingga hanya pantulan 35 Hz yang tersisa. Persentase menunjukkan amplitudo tiap komponen yang lolos.">
      <Svg h={265} label="Sinyal sebelum dan sesudah filter">
        <Trace x={120} v={sig(false)} label="sebelum" col={C.b} /><Trace x={300} v={sig(true)} label="sesudah" col={C.a} />
        {comps.map(([f, , n], i) => <Txt key={n} x={390} y={90 + i * 40}>{n}: lolos {(gain(f) * 100).toFixed(0)} %</Txt>)}
      </Svg>
      <Slider label="Batas bawah f₁" v={lo} set={a} min={2} max={60} unit="Hz" /><Slider label="Batas atas f₂" v={hi} set={b} min={20} max={150} unit="Hz" />
    </Box>
  )
}

function TX() {
  const [v1, a] = useState(600), [v2, b] = useState(1800), [h, c] = useState(15)
  const ok = v2 > v1, ic = ok ? Math.asin(v1 / v2) : 0
  const ti = ok ? (2 * h * Math.cos(ic)) / v1 : 0, xco = ok ? 2 * h * Math.sqrt((v2 + v1) / (v2 - v1)) : Infinity, xc = 2 * h * Math.tan(ic)
  const xmax = 100, tmax = 0.18
  const X = (x: number) => 46 + (x / xmax) * 540, Y = (t: number) => 190 - (t / tmax) * 170
  return (
    <Box title="Simulasi: kurva waktu tempuh refraksi (T–X)" note="Lingkaran menandai jarak silang: setelah titik itu gelombang bias (refraksi) tiba lebih dulu daripada gelombang langsung.">
      <Svg h={330} label="Kurva T-X dan penampang">
        <line x1="46" x2="586" y1="190" y2="190" stroke={C.m} /><line x1="46" x2="46" y1="20" y2="190" stroke={C.m} />
        {[0, 20, 40, 60, 80, 100].map((x) => <Txt key={x} x={X(x)} y={205} a="middle">{x}</Txt>)}
        {[0, 60, 120, 180].map((t) => <Txt key={t} x={40} y={Y(t / 1000) + 4} a="end">{t}</Txt>)}
        <Txt x={50} y={14}>waktu (ms)</Txt><Txt x={586} y={220} a="end">jarak (m)</Txt>
        <path d={path(seq(50, 0, Math.min(xmax, tmax * v1)).map((x) => [X(x), Y(x / v1)]))} stroke={C.b} strokeWidth="2.5" fill="none" />
        {ok && xc < xmax && <path d={path(seq(50, xc, xmax).map((x) => [X(x), Y(x / v2 + ti)]))} stroke={C.a} strokeWidth="2.5" fill="none" />}
        {xco < xmax && <circle cx={X(xco)} cy={Y(xco / v1)} r="6" fill="none" stroke="#122b3c" strokeWidth="2" />}
        <rect x="46" y="235" width="540" height={Math.min(h * 2, 80)} fill="#d5e8f1" /><rect x="46" y={235 + Math.min(h * 2, 80)} width="540" height={90 - Math.min(h * 2, 80)} fill="#f0dcc4" />
        {ok && xc < 90 && <path d={path([[X(0), 235], [X(xc / 2), 235 + Math.min(h * 2, 80)], [X(90 - xc / 2), 235 + Math.min(h * 2, 80)], [X(90), 235]])} stroke={C.a} strokeWidth="2" fill="none" />}
        <circle cx={X(0)} cy="235" r="5" fill={C.d} />
      </Svg>
      <p className="text-xs">{ok ? <>i<sub>c</sub> = {((ic * 180) / Math.PI).toFixed(1)}° · waktu intersep = {(ti * 1000).toFixed(1)} ms · jarak silang = {xco.toFixed(1)} m</> : 'V₂ ≤ V₁: tidak ada gelombang bias kritis (inilah masalah lapisan kecepatan rendah).'}</p>
      <Slider label="V₁ (atas)" v={v1} set={a} min={300} max={2000} step={50} unit="m/s" /><Slider label="V₂ (bawah)" v={v2} set={b} min={600} max={4000} step={100} unit="m/s" /><Slider label="Ketebalan h" v={h} set={c} min={2} max={35} unit="m" />
    </Box>
  )
}

function Nmo() {
  const [v, set] = useState(1700)
  const t0 = 0.4, vt = 2000, off = Array.from({ length: 13 }, (_, i) => i * 100)
  const Y = (t: number) => 20 + ((t - 0.25) / 0.53) * 220
  const trace = (cx: number, tc: number, key: number) => <path key={key} d={path(seq(90, -0.05, 0.05).map((d) => [cx + 14 * ricker(d, 30), Y(tc + d)]))} fill="none" stroke="#1d3347" />
  return (
    <Box title="Simulasi: koreksi NMO dan pemilihan kecepatan" note="Cari kecepatan yang membuat event di kanan benar-benar datar. Itulah inti analisis kecepatan (kecepatan benar pada contoh ini 2000 m/s).">
      <Svg h={250} label="Hiperbola sebelum dan sesudah NMO">
        {off.map((x, i) => trace(20 + i * 21, Math.hypot(t0, x / vt), i))}
        {off.map((x, i) => trace(320 + i * 21, t0 + Math.hypot(t0, x / vt) - Math.hypot(t0, x / v), i))}
        <line x1="310" x2="590" y1={Y(t0)} y2={Y(t0)} stroke={C.b} strokeDasharray="4 3" />
        <Txt x={145} y={14} a="middle">CMP gather (offset 0–1200 m)</Txt><Txt x={450} y={14} a="middle">sesudah NMO (V = {v} m/s)</Txt>
      </Svg>
      <Slider label="Kecepatan NMO" v={v} set={set} min={1400} max={2800} step={50} unit="m/s" />
    </Box>
  )
}

function Difraksi() {
  const [v, set] = useState(1600)
  const x0 = 300, t0 = 0.3, vt = 2000, xs = seq(31, 30, 570)
  const t = (x: number, vv: number) => Math.hypot(t0, (2 * (x - x0)) / vv)
  const Y = (tt: number) => 20 + ((tt - 0.25) / 0.3) * 200
  const fit = xs.reduce((s, x) => s + ricker(t(x, v) - t(x, vt), 30), 0) / xs.length
  return (
    <Box title="Simulasi: prinsip migrasi Kirchhoff pada sebuah titik difraktor" note="Migrasi menjumlahkan data sepanjang kurva jingga lalu menaruh hasilnya di puncak. Jumlahnya maksimum bila kecepatan benar (2000 m/s).">
      <Svg h={250} label="Hiperbola difraksi dan kurva penjumlahan">
        {xs.map((x) => <path key={x} d={path(seq(50, -0.03, 0.03).map((d) => [x + 7 * ricker(d, 30), Y(t(x, vt) + d)]))} fill="none" stroke="#1d3347" />)}
        <path d={path(xs.map((x) => [x, Y(t(x, v))]))} fill="none" stroke={C.b} strokeWidth="2" />
        <circle cx={x0} cy={Y(t0)} r="5" fill={C.a} />
        <rect x="20" y="232" width="560" height="10" fill={C.g} /><rect x="20" y="232" width={560 * Math.max(0, fit)} height="10" fill={C.a} />
        <Txt x={20} y={14}>Energi terkumpul: {(Math.max(0, fit) * 100).toFixed(0)} %</Txt>
      </Svg>
      <Slider label="Kecepatan migrasi" v={v} set={set} min={1400} max={2800} step={50} unit="m/s" />
    </Box>
  )
}

function Lokasi() {
  const st: [number, number][] = [[90, 60], [500, 90], [260, 250]], src = [320, 130], k = 8.4, px = 2.2
  const [e, set] = useState<number[]>([0, 0, 0])
  return (
    <Box title="Simulasi: menentukan episenter dengan selisih waktu S − P" note="Tiap stasiun memberi satu lingkaran berjari-jari 8,4 × (tS − tP) km. Tambahkan galat waktu untuk melihat lingkaran tidak lagi bertemu di satu titik.">
      <Svg h={300} label="Triangulasi episenter">
        {st.map(([x, y], i) => { const d = Math.hypot(x - src[0], y - src[1]) / px; const ts = d / k + e[i]; const col = [C.a, C.b, C.c][i]
          return <g key={i}><circle cx={x} cy={y} r={Math.max(0, ts * k * px)} fill="none" stroke={col} strokeWidth="1.5" /><path d={`M${x},${y - 8} l8,14 h-16z`} fill={col} /><Txt x={x} y={y + 22} a="middle" c={col}>S{i + 1}: {ts.toFixed(1)} s</Txt></g> })}
        <circle cx={src[0]} cy={src[1]} r="5" fill={C.d} /><Txt x={src[0] + 9} y={src[1] + 4} c={C.d}>sumber</Txt>
      </Svg>
      {[0, 1, 2].map((i) => <Slider key={i} label={`Galat stasiun ${i + 1}`} v={e[i]} set={(n) => set(e.map((q, j) => (j === i ? n : q)))} min={-3} max={3} step={0.25} unit="s" />)}
    </Box>
  )
}

function solve(A: number[][], b: number[]) {
  const M = A.map((r, i) => [...r, b[i]]), n = b.length
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    ;[M[c], M[p]] = [M[p], M[c]]
    for (let r = 0; r < n; r++) if (r !== c && M[c][c]) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k] }
  }
  return M.map((r, i) => r[n] / r[i])
}
function Regularisasi() {
  const [lg, set] = useState(-8)
  const xs = seq(14, -1, 1), truth = (x: number) => 0.6 * Math.sin(2.5 * x), ys = xs.map((x, i) => truth(x) + (rnd(i + 3) - 0.5) * 0.5)
  const deg = 10, lam = 10 ** lg
  const phi = (x: number) => Array.from({ length: deg + 1 }, (_, k) => x ** k)
  const Phi = xs.map(phi)
  const coef = solve(Array.from({ length: deg + 1 }, (_, i) => Array.from({ length: deg + 1 }, (_, j) => Phi.reduce((s, r) => s + r[i] * r[j], 0) + (i === j ? lam : 0))), Array.from({ length: deg + 1 }, (_, i) => Phi.reduce((s, r, n) => s + r[i] * ys[n], 0)))
  const f = (x: number) => phi(x).reduce((s, p, k) => s + p * coef[k], 0)
  const mis = Math.sqrt(xs.reduce((s, x, i) => s + (f(x) - ys[i]) ** 2, 0) / xs.length)
  const err = Math.sqrt(seq(100, -1, 1).reduce((s, x) => s + (f(x) - truth(x)) ** 2, 0) / 100)
  const X = (x: number) => 300 + x * 280, Y = (y: number) => 110 - Math.max(-1.3, Math.min(1.3, y)) * 80
  return (
    <Box title="Simulasi: regularisasi (polinom derajat 10 pada data bernoise)" note="λ kecil: kurva mengejar noise. λ besar: terlalu kaku. Yang terbaik membuat galat terhadap kebenaran (bukan misfit data) paling kecil.">
      <Svg h={225} label="Pencocokan kurva dengan regularisasi">
        <path d={path(seq(150, -1, 1).map((x) => [X(x), Y(truth(x))]))} fill="none" stroke={C.m} strokeDasharray="4 4" />
        <path d={path(seq(200, -1, 1).map((x) => [X(x), Y(f(x))]))} fill="none" stroke={C.a} strokeWidth="2.5" />
        {xs.map((x, i) => <circle key={i} cx={X(x)} cy={Y(ys[i])} r="4" fill={C.b} />)}
        <Txt x={10} y={216}>misfit data {mis.toFixed(3)} · galat terhadap kebenaran {err.toFixed(3)}</Txt>
      </Svg>
      <Slider label="log₁₀ λ" v={lg} set={set} min={-8} max={2} step={0.5} />
    </Box>
  )
}

function Ambang() {
  const [th, set] = useState(50)
  const noise = Array.from({ length: 200 }, (_, i) => Math.max(0, Math.min(99, 30 + 16 * Math.sqrt(-2 * Math.log(rnd(i) || 0.5)) * Math.cos(6.28 * rnd(i + 500)))))
  const quake = Array.from({ length: 60 }, (_, i) => Math.max(0, Math.min(99, 68 + 14 * Math.sqrt(-2 * Math.log(rnd(i + 900) || 0.5)) * Math.cos(6.28 * rnd(i + 1500)))))
  const TP = quake.filter((v) => v >= th).length, FN = quake.length - TP, FP = noise.filter((v) => v >= th).length, TN = noise.length - FP
  const P = TP + FP ? TP / (TP + FP) : 0, R = TP / (TP + FN), F = P + R ? (2 * P * R) / (P + R) : 0
  const hist = (v: number[]) => Array.from({ length: 25 }, (_, b) => v.filter((x) => Math.floor(x / 4) === b).length)
  return (
    <Box title="Simulasi: ambang keputusan, precision, dan recall" note="Skor buatan untuk 200 jendela noise (abu) dan 60 gempa (hijau). Ambang rendah: sedikit gempa terlewat tetapi banyak alarm palsu.">
      <Svg h={170} label="Sebaran skor dan ambang">
        {hist(noise).map((n, b) => <rect key={b} x={b * 24 + 2} y={140 - n * 3.4} width="20" height={n * 3.4} fill={C.m} fillOpacity="0.6" />)}
        {hist(quake).map((n, b) => <rect key={b} x={b * 24 + 2} y={140 - n * 3.4} width="20" height={n * 3.4} fill={C.a} fillOpacity="0.7" />)}
        <line x1={th * 6} x2={th * 6} y1="5" y2="145" stroke={C.b} strokeWidth="2.5" /><Txt x={th * 6 + 6} y={16} c={C.b}>ambang {(th / 100).toFixed(2)}</Txt>
        <Txt x={2} y={162}>skor 0</Txt><Txt x={598} y={162} a="end">skor 1</Txt>
      </Svg>
      <p className="text-xs tabular-nums">TP {TP} · FP {FP} · FN {FN} · TN {TN} → precision {P.toFixed(2)}, recall {R.toFixed(2)}, F1 {F.toFixed(2)}, akurasi {((TP + TN) / 260).toFixed(2)}</p>
      <Slider label="Ambang (%)" v={th} set={set} min={5} max={95} />
    </Box>
  )
}

function Kernel() {
  const [pos, set] = useState(20), [k, setK] = useState('tepi')
  const sig = Array.from({ length: 50 }, (_, i) => (i < 25 ? (rnd(i) - 0.5) * 0.2 : Math.sin((i - 25) * 0.9) * Math.exp(-(i - 25) / 18)))
  const ker: Record<string, number[]> = { tepi: [-1, -1, 0, 1, 1], halus: [0.2, 0.2, 0.2, 0.2, 0.2], puncak: [-0.5, 0, 1, 0, -0.5] }
  const out = sig.map((_, i) => ker[k].reduce((s, w, j) => s + w * (sig[i + j - 2] ?? 0), 0))
  const act = out.map((v) => Math.max(0, v))
  const X = (i: number) => 10 + i * 11.8
  const row = (v: number[], y: number, col: string) => <path d={path(v.map((a, i) => [X(i), y - a * 28]))} fill="none" stroke={col} strokeWidth="2" />
  return (
    <Box title="Simulasi: cara kerja satu filter CNN 1-D" note="Filter digeser sepanjang sinyal; di tiap posisi dikalikan lalu dijumlahkan. Pada CNN, angka di dalam filter tidak ditulis manusia, melainkan dipelajari dari data.">
      <Svg h={250} label="Konvolusi filter pada sinyal">
        <rect x={X(pos - 2) - 5} y="15" width={4 * 11.8 + 10} height="75" fill={C.b} fillOpacity="0.2" stroke={C.b} />
        {row(sig, 55, '#1d3347')}{row(out, 140, C.c)}{row(act, 225, C.a)}
        <circle cx={X(pos)} cy={140 - out[pos] * 28} r="5" fill={C.b} />
        <Txt x={10} y={12}>sinyal masukan</Txt><Txt x={10} y={105}>hasil konvolusi: {out[pos].toFixed(2)} di posisi {pos}</Txt><Txt x={10} y={190}>sesudah ReLU: max(0, z)</Txt>
      </Svg>
      <div className="flex gap-2 mb-1">{Object.keys(ker).map((n) => <button key={n} className={n === k ? 'btn !py-1' : 'btn2 !py-1'} onClick={() => setK(n)}>{n} [{ker[n].join(', ')}]</button>)}</div>
      <Slider label="Posisi filter" v={pos} set={set} min={2} max={47} />
    </Box>
  )
}

const Flow = ({ title, items, note }: { title: string; items: string[]; note?: string }) => (
  <Box title={title} note={note}>
    <div className="flex flex-wrap items-center gap-2 text-xs">{items.map((s, i) => <span key={s} className="flex items-center gap-2"><span className="rounded-lg border border-line bg-soft px-3 py-2">{s}</span>{i < items.length - 1 && <span className="text-brand">→</span>}</span>)}</div>
  </Box>
)

function Split() {
  const row = (y: number, label: string, pick: (i: number) => boolean) => <g><Txt x={4} y={y + 14}>{label}</Txt>
    {Array.from({ length: 24 }, (_, i) => <rect key={i} x={140 + i * 18 + Math.floor(i / 6) * 6} y={y} width="15" height="20" rx="3" fill={pick(i) ? C.b : C.a} />)}</g>
  return (
    <Box title="Gambar: pembagian acak vs per kejadian" note="Tiap kelompok berisi 6 trace dari gempa yang sama. Hijau data latih, jingga data uji. Pada pembagian acak, gempa yang sama muncul di keduanya sehingga skor tampak terlalu bagus.">
      <Svg h={90} label="Perbandingan skema pembagian data">
        {row(10, 'Acak (bocor)', (i) => rnd(i * 7) < 0.3)}{row(52, 'Per kejadian (benar)', (i) => i >= 18)}
      </Svg>
    </Box>
  )
}

export const sims: Record<string, () => ReactNode> = {
  partikel: () => <Partikel />, snell: () => <Snell />, impedansi: () => <Impedansi />, geometri: () => <Geometri />, aliasing: () => <Aliasing />,
  konvolusi: () => <Konvolusi />, filter: () => <Filter />, tx: () => <TX />, nmo: () => <Nmo />, difraksi: () => <Difraksi />, lokasi: () => <Lokasi />,
  regularisasi: () => <Regularisasi />, ambang: () => <Ambang />, kernel: () => <Kernel />, split: () => <Split />,
  alur: () => <Flow title="Gambar: alur kerja metode seismik" items={['Perencanaan survei', 'Akuisisi', 'QC', 'Pengolahan', 'Pemodelan / inversi', 'Interpretasi geologi']} note="Kesalahan di tahap awal terbawa ke semua tahap sesudahnya." />,
  mlalur: () => <Flow title="Gambar: alur proyek machine learning" items={['Pertanyaan', 'Data + label', 'Bagi data', 'Baseline fisika', 'Latih', 'Validasi', 'Uji sekali', 'Interpretasi']} />,
  unet: () => <Flow title="Gambar: susunan U-Net (PhaseNet)" items={['3 komponen Z-N-E', 'Encoder: konvolusi + perkecil', 'Lapisan terdalam (konteks)', 'Decoder: perbesar + skip', 'Peluang P, S, noise per sampel']} />,
}
