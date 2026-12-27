import { useEffect, useState } from 'react'
import { labs, moduleTheory, modules, quizzes } from '../content'
import Theory from '../lib/Theory'
import { listProgress, saveProgress } from '../lib/store'

export default function Module({ id }: { id: string }) {
  const [ans, setAns] = useState<Record<number, number>>({})
  const [done, setDone] = useState(false)
  const [msg, setMsg] = useState('')
  const q = quizzes[id] ?? []
  const title = modules.find(([m]) => m === id)?.[1]
  useEffect(() => { listProgress().then((p) => setDone(!!p.find((x) => x.module_id === id)?.done)).catch((e) => setMsg(e.message)) }, [id])
  if (!title) return <p>Modul tidak ditemukan.</p>
  const score = q.filter((x, i) => ans[i] === x[2]).length
  const save = () => saveProgress({ module_id: id, done: true, quiz_score: Object.keys(ans).length ? score : null })
    .then(() => { setDone(true); setMsg('Progres disimpan.') }).catch((e) => setMsg(e.message))
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">{title} {done && <span className="text-sm text-teal-700">· selesai</span>}</h1>
      <div className="card"><Theory text={moduleTheory(id)} /></div>
      {labs.some((l) => l.module === id) && (
        <div className="card">Praktikkan: {labs.filter((l) => l.module === id).map((l) => <a key={l.id} className="btn2 inline-block m-1" href={`#/lab/${l.id}`}>{l.title}</a>)}</div>
      )}
      <div className="card space-y-3">
        <h2 className="font-semibold">Kuis singkat</h2>
        {q.map(([tanya, opsi, benar, why], i) => (
          <fieldset key={i}>
            <legend className="font-medium text-sm">{i + 1}. {tanya}</legend>
            {opsi.map((o, k) => <label key={k} className="block text-sm"><input type="radio" name={id + i} checked={ans[i] === k} onChange={() => setAns({ ...ans, [i]: k })} /> {o}</label>)}
            {ans[i] !== undefined && <p className={`text-sm ${ans[i] === benar ? 'text-teal-700' : 'text-red-700'}`}>{ans[i] === benar ? 'Benar.' : 'Belum tepat.'} {why}</p>}
          </fieldset>
        ))}
        <button className="btn" onClick={save}>Tandai selesai</button> <span className="text-sm">{msg}</span>
      </div>
    </div>
  )
}
