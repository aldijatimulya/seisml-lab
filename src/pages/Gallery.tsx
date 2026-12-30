import { Images, Mountain, Ship, ScanLine, Waypoints } from 'lucide-react'
import { Banner, Figures } from '../lib/Bingkai'
import { groupName, pics, type Group } from '../lib/gambar'

const icons = { prinsip: Waypoints, darat: Mountain, laut: Ship, citra: ScanLine }

export default function Gallery({ id }: { id: string }) {
  const g = (id in groupName ? id : 'prinsip') as Group
  return (
    <div className="space-y-4 max-w-[1400px] mx-auto">
      <Banner img="konvoi" icon={<Images size={28} />} title="Galeri seismik">Dari prinsip dasar, pekerjaan lapangan di darat dan laut, sampai citra bawah permukaan.</Banner>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Kelompok gambar">
        {(Object.keys(groupName) as Group[]).map((k) => { const Icon = icons[k]; return <a key={k} href={`#/galeri/${k}`} aria-current={k === g ? 'page' : undefined} className={k === g ? 'btn' : 'btn2'}><Icon size={16} />{groupName[k]}</a> })}
      </div>
      <Figures key={g} list={pics.filter((p) => p.group === g)} className="sm:grid-cols-2 xl:grid-cols-3" />
    </div>
  )
}
