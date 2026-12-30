/** Ilustrasi asli (SVG) untuk kartu. Deterministik, tanpa gambar luar. */
const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }

export function Thumb({ kind }: { kind: number }) {
  return (
    <svg viewBox="0 0 200 80" preserveAspectRatio="xMidYMid slice" className="h-20 w-full" style={{ background: '#eef6fa' }} aria-hidden="true">
      {kind === 0 && Array.from({ length: 400 }, (_, i) => {
        const x = (i % 40) * 5, y = Math.floor(i / 40) * 8
        const v = Math.exp(-(((y - 38 - 8 * Math.sin(x / 30)) / 14) ** 2)) * 0.8 + rnd(i) * 0.35
        return <rect key={i} x={x} y={y} width="5.5" height="8.5" fill={v > 0.55 ? `rgb(189 58 41 / ${v})` : `rgb(31 100 173 / ${0.65 - v})`} />
      })}
      {kind === 1 && <>
        <rect y="48" width="200" height="32" fill="#dea876" />
        <path d="M10 52 L190 52" stroke="#33475b" strokeDasharray="2 3" />
        {Array.from({ length: 8 }, (_, i) => <g key={i} transform={`translate(${22 + i * 22} 40)`}><rect x="-5" width="10" height="9" rx="2" fill="#bd3a29" /><path d="M0 9 v7" stroke="#122b3c" strokeWidth="2" /></g>)}
        {[14, 24, 34].map((r) => <path key={r} d={`M${22 - r} 54 a${r} ${r * 0.7} 0 0 0 ${r * 2} 0`} fill="none" stroke="#1f64ad" opacity="0.7" />)}
      </>}
      {kind === 2 && Array.from({ length: 11 }, (_, k) => (
        <path key={k} d={'M' + Array.from({ length: 51 }, (_, i) => `${i * 4},${k * 8 + 4 * Math.sin(i / 7 + k / 3) + (i > 28 ? 6 : 0) + rnd(i * 13 + k) * 2}`).join(' L')} fill="none" stroke={k % 2 ? '#c48a4c' : '#8f9bb8'} strokeWidth="3.5" />
      ))}
      {kind === 3 && [20, 65, 135, 180].slice(0, 4).map((x, l, xs) => [14, 34, 54, 70].map((y) => (
        <g key={`${l}-${y}`}>
          {l < 3 && [14, 34, 54, 70].map((z) => <path key={z} d={`M${x} ${y} L${xs[l + 1]} ${z}`} stroke="#1f64ad" strokeOpacity="0.25" />)}
          <circle cx={x} cy={y} r="4.5" fill="#0a6a73" />
        </g>
      )))}
    </svg>
  )
}
