import { useEffect, useState } from 'react'
import Theory from '../lib/Theory'
import refs from '../../docs/REFERENSI.md?raw'
import { supabase, user } from '../lib/store'

export const References = () => <div className="max-w-3xl card"><Theory text={refs} /></div>

export function Account() {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [who, setWho] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  useEffect(() => { user().then((u) => setWho(u?.email ?? null)) }, [])
  if (!supabase) return <div className="card max-w-md">Supabase belum dikonfigurasi. Aplikasi tetap berjalan; data disimpan di browser ini. Lihat README bagian “Supabase”.</div>
  const act = async (signup: boolean) => {
    const { data, error } = signup ? await supabase!.auth.signUp({ email, password: pw, options: { emailRedirectTo: location.href.split('#')[0] } }) : await supabase!.auth.signInWithPassword({ email, password: pw })
    if (error) return setMsg(error.message)
    setWho(data.session?.user.email ?? null)
    setMsg(data.session ? 'Berhasil masuk.' : 'Cek email untuk konfirmasi, lalu masuk.')
  }
  return (
    <div className="card max-w-md space-y-2">
      <h1 className="text-xl font-bold">Akun</h1>
      {who ? <><p>Masuk sebagai {who}</p><button className="btn2" onClick={() => supabase!.auth.signOut().then(() => setWho(null))}>Keluar</button></> : <>
        <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="input" type="password" placeholder="Kata sandi (min. 6)" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button className="btn mr-2" onClick={() => act(false)}>Masuk</button><button className="btn2" onClick={() => act(true)}>Daftar</button></>}
      <p className="text-sm">{msg}</p>
    </div>
  )
}
