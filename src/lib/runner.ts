import PyWorker from './pyWorker?worker'
let worker: Worker | null = null
let seq = 0
let cancel: (() => void) | null = null

export function stopPython() { worker?.terminate(); worker = null; cancel?.() }

export function runPython(msg: { code: string; params: any; packages: string[]; file?: { name: string; buffer: ArrayBuffer }; assets?: { name: string; buffer: ArrayBuffer }[] }, onStatus: (s: string) => void): Promise<any> {
  if (cancel) stopPython() // hanya satu proses berjalan
  worker ??= new PyWorker()
  const id = ++seq
  const w = worker
  return new Promise((resolve, reject) => {
    const done = () => { cancel = null; w.onmessage = w.onerror = null }
    cancel = () => { done(); reject(new Error('Dihentikan.')) }
    w.onerror = (e) => { done(); w.terminate(); worker = null; reject(new Error(e.message || 'Worker gagal dimuat')) }
    w.onmessage = (e) => {
      const d = e.data
      if (d.id !== id) return
      if (d.status) return onStatus(d.status)
      done()
      d.error ? reject(new Error(d.error)) : resolve(d.result)
    }
    w.postMessage({ ...msg, id })
  })
}
