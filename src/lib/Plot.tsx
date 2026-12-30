import Plotly from 'plotly.js-dist-min'
import { useEffect, useRef } from 'react'
export type Figure = { data: any[]; layout: any }
export default function Plot({ fig }: { fig: Figure }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current!
    const l = fig.layout
    Plotly.newPlot(el, fig.data, {
      height: 340, legend: { orientation: 'h', y: -0.25 }, margin: { l: 55, r: 15, t: 40, b: 45 }, ...l,
      paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)', font: { size: 11, color: '#2f475a', family: 'Figtree Variable, sans-serif' },
      colorway: ['#0a6a73', '#c8781a', '#1f64ad', '#7a4fa3', '#3c8c4a', '#bd3a29', '#b83c79', '#8a7a12'],
      xaxis: { automargin: true, gridcolor: '#dfe8e7', zerolinecolor: '#a9bfbd', ...l.xaxis },
      yaxis: { automargin: true, gridcolor: '#dfe8e7', zerolinecolor: '#a9bfbd', ...l.yaxis },
    }, { responsive: true, displaylogo: false })
    const ro = new ResizeObserver(() => Plotly.Plots.resize(el))
    ro.observe(el)
    return () => { ro.disconnect(); Plotly.purge(el) }
  }, [fig])
  return <div ref={ref} className="w-full min-w-0" />
}
