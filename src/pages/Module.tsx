import { Banner, Figures } from '../lib/Bingkai'
import { byId } from '../lib/gambar'
import { Check } from 'lucide-react'
import { moduleIcon } from '../lib/icons'
import { useEffect, useRef, useState } from 'react'
import { labs, moduleTheory, modules, quizzes } from '../content'
import Theory from '../lib/Theory'
import { Aside, Toc, columns } from '../lib/SidePanel'
import ReviewPanel from './ReviewPanel'
import { sims } from '../lib/Sims'
import { listProgress, saveProgress } from '../lib/store'

const cover: Record<string, string> = { m1: 'vibroseis', m2: 'kabel-geophone', m3: 'atribut', m4: 'evolusi-citra', m5: 'hosgri', m6: 'atribut', m7: 'evolusi-citra', m8: 'pasang-geophone' }
const figures: Record<string, string[]> = {
  m1: ['refleksi-refraksi', 'skema-refleksi'], m2: ['prinsip-darat', 'pasang-geophone', 'streamer-3d', 'lintasan-laut'],
  m4: ['interpretasi-sesar', 'hosgri', 'atribut', 'evolusi-citra'],
}

export default function Module({ id }: { id: string }) {
  const [ans, setAns] = useState<Record<number, number>>({})
  const [done, setDone] = useState(false)
  const [msg, setMsg] = useState('')
  const body = useRef<HTMLDivElement>(null)
  const q = quizzes[id] ?? []
  const title = modules.find(([m]) => m === id)?.[1]
  useEffect(() => { listProgress().then((p) => setDone(!!p.find((x) => x.module_id === id)?.done)).catch((e) => setMsg(e.message)) }, [id])
  if (!title) return <p>Modul tidak ditemukan.</p>
  const score = q.filter((x, i) => ans[i] === x[2]).length
  const save = () => saveProgress({ module_id: id, done: true, quiz_score: Object.keys(ans).length ? score : null })
    .then(() => { setDone(true); setMsg('Progres disimpan.') }).catch((e) => setMsg(e.message))
  const Icon = moduleIcon[id] ?? moduleIcon.m1
  return (
    <div className={columns}>
    <div className="space-y-4 min-w-0">
      <Banner img={cover[id]} icon={<Icon size={28} />} title={title}>{done ? 'Modul sudah ditandai selesai.' : undefined}</Banner>
      <div className="card min-w-0" ref={body}>
        {moduleTheory(id).split(/^\[\[(\w+)\]\]\s*$/m).map((part, i) => (i % 2 ? <div key={i}>{sims[part]?.()}</div> : <Theory key={i} text={part} />))}
      </div>
      {figures[id] && <div className="card"><h2 className="font-bold mb-3">Gambar pendukung</h2><Figures list={byId(...figures[id])} /></div>}
      {labs.some((l) => l.module === id) && (
        <div className="card">Praktikkan: {labs.filter((l) => l.module === id).map((l) => <a key={l.id} className="btn2 inline-block m-1" href={`#/lab/${l.id}`}>{l.title}</a>)}</div>
      )}
      <div className="card space-y-3">
        <h2 className="font-semibold">Kuis singkat</h2>
        {q.map(([tanya, opsi, benar, why], i) => (
          <fieldset key={i}>
            <legend className="font-medium text-sm">{i + 1}. {tanya}</legend>
            {opsi.map((o, k) => <label key={k} className="block text-sm"><input type="radio" name={id + i} checked={ans[i] === k} onChange={() => setAns({ ...ans, [i]: k })} /> {o}</label>)}
            {ans[i] !== undefined && <p className={`text-sm ${ans[i] === benar ? 'text-brand' : 'text-seisred'}`}>{ans[i] === benar ? 'Benar.' : 'Belum tepat.'} {why}</p>}
          </fieldset>
        ))}
        <button className="btn" onClick={save}><Check size={15} />Tandai selesai</button> <span className="text-sm">{msg}</span>
      </div>
    </div>
    <Aside><Toc target={body} /><ReviewPanel id={id} /></Aside>
    </div>
  )
}
