/// <reference lib="webworker" />
const files = import.meta.glob('../py/*.py', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const BASE = import.meta.env.VITE_PYODIDE_URL || 'https://cdn.jsdelivr.net/pyodide/v0.28.3/full/'
let ready: Promise<any> | null = null

async function init() {
  const { loadPyodide } = await import(/* @vite-ignore */ BASE + 'pyodide.mjs')
  const py = await loadPyodide({ indexURL: BASE })
  py.FS.mkdirTree('/seisml')
  for (const [path, src] of Object.entries(files)) py.FS.writeFile('/seisml/' + path.split('/').pop(), src)
  py.runPython("import sys; sys.path.insert(0, '/seisml')")
  return py
}

self.onmessage = async (e: MessageEvent) => {
  const { id, code, params, packages, file, assets = [] } = e.data
  const status = (s: string) => self.postMessage({ id, status: s })
  try {
    status('Memuat Python (pertama kali bisa 10–60 detik)…')
    ready ??= init().catch((err) => { ready = null; throw err })
    const py = await ready
    status('Memuat pustaka: ' + packages.join(', ') + '…')
    await py.loadPackage(packages)
    py.FS.mkdirTree('/data')
    for (const a of assets) py.FS.writeFile('/data/' + a.name, new Uint8Array(a.buffer))
    if (file) {
      py.FS.writeFile('/tmp/upload', new Uint8Array(file.buffer))
      params.file_path = '/tmp/upload'
      params.file_name = file.name
    }
    status('Menghitung…')
    py.globals.set('_code', code)
    py.globals.set('_params', JSON.stringify(params))
    const out = py.runPython(`
import json
_ns = {"__name__": "lab"}
exec(compile(_code, "<lab>", "exec"), _ns)
json.dumps(_ns["run"](json.loads(_params)), allow_nan=False, default=lambda o: o.item())
`)
    self.postMessage({ id, result: JSON.parse(out) })
  } catch (err: any) {
    const lines = String(err?.message ?? err).trim().split('\n')
    const i = lines.findIndex((l) => l.startsWith('ValueError: '))
    // pesan validasi ditampilkan bersih; kesalahan lain tetap dengan jejaknya
    self.postMessage({ id, error: i >= 0 ? lines.slice(i).join('\n').slice(12) : lines.slice(-4).join('\n') })
  }
}
