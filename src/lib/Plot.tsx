import Plotly from 'plotly.js-dist-min'
import { useEffect, useRef } from 'react'
export type Figure = { data: any[]; layout: any }
export default function Plot({ fig }: { fig: Figure }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current!
    const l = fig.layout
    Plotly.newPlot(el, fig.data, {
      height: 340, font: { size: 11 }, legend: { orientation: 'h', y: -0.25 }, margin: { l: 55, r: 15, t: 40, b: 45 }, ...l,
      xaxis: { automargin: true, ...l.xaxis }, yaxis: { automargin: true, ...l.yaxis },
    }, { responsive: true, displaylogo: false })
    const ro = new ResizeObserver(() => Plotly.Plots.resize(el))
    ro.observe(el)
    return () => { ro.disconnect(); Plotly.purge(el) }
  }, [fig])
  return <div ref={ref} className="w-full min-w-0" />
}
