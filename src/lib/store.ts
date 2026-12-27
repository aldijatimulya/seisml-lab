/** Penyimpanan: Supabase bila sudah login, localStorage bila belum. */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null

export type Experiment = { id?: string; lab_id: string; params: any; metrics: any; code: string; note: string; created_at?: string }
export type Progress = { module_id: string; done: boolean; quiz_score: number | null }

const local = <T,>(k: string): T[] => { try { return JSON.parse(localStorage.getItem('seisml:' + k) || '[]') } catch { return [] } }
const put = (k: string, v: unknown) => { try { localStorage.setItem('seisml:' + k, JSON.stringify(v)) } catch { throw new Error('Penyimpanan browser penuh atau diblokir.') } }

export async function user() { return supabase ? (await supabase.auth.getSession()).data.session?.user ?? null : null }

export async function saveExperiment(x: Experiment) {
  if (await user()) {
    const { error } = await supabase!.from('experiments').insert(x)
    if (error) throw new Error(error.message)
    return 'Tersimpan di Supabase.'
  }
  put('experiments', [{ ...x, id: crypto.randomUUID(), created_at: new Date().toISOString() }, ...local<Experiment>('experiments')].slice(0, 50))
  return 'Tersimpan di browser ini (belum login).'
}
export async function listExperiments(): Promise<Experiment[]> {
  if (await user()) {
    const { data, error } = await supabase!.from('experiments').select('*').order('created_at', { ascending: false }).limit(100)
    if (error) throw new Error(error.message)
    return data
  }
  return local('experiments')
}
export async function listProgress(): Promise<Progress[]> {
  if (await user()) {
    const { data, error } = await supabase!.from('progress').select('module_id, done, quiz_score')
    if (error) throw new Error(error.message)
    return data
  }
  return local('progress')
}
export async function saveProgress(p: Progress) {
  const u = await user()
  if (u) {
    const { error } = await supabase!.from('progress').upsert({ user_id: u.id, ...p }, { onConflict: 'user_id,module_id' })
    if (error) throw new Error(error.message)
  } else put('progress', [...local<Progress>('progress').filter((q) => q.module_id !== p.module_id), p])
}
export async function uploadDataset(file: File) {
  const u = await user()
  if (!u) throw new Error('Login dulu untuk menyimpan file.')
  const path = `${u.id}/${Date.now()}-${file.name.replace(/[^\w.-]+/g, '_')}`
  const up = await supabase!.storage.from('datasets').upload(path, file)
  if (up.error) throw new Error(up.error.message)
  const { error } = await supabase!.from('datasets').insert({ name: file.name, path, size_bytes: file.size })
  if (error) throw new Error(error.message)
}
export async function countDatasets(): Promise<number | null> {
  if (!(await user())) return null
  const { count, error } = await supabase!.from('datasets').select('*', { count: 'exact', head: true })
  if (error) throw new Error(error.message)
  return count
}
