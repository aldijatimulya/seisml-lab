import katex from 'katex'
import { marked } from 'marked'
import { useMemo } from 'react'

/** Markdown + LaTeX: rumus disisihkan dulu agar tidak dirusak parser markdown. */
export default function Theory({ text }: { text: string }) {
  const html = useMemo(() => {
    const math: string[] = []
    const keep = (tex: string, displayMode: boolean) => {
      math.push(katex.renderToString(tex, { displayMode, throwOnError: false }))
      return `@@M${math.length - 1}@@`
    }
    const src = text
      .replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => keep(t, true))
      .replace(/\$([^$\n]+?)\$/g, (_, t) => keep(t, false))
    return (marked.parse(src) as string).replace(/@@M(\d+)@@/g, (_, i) => math[+i])
  }, [text])
  return <div className="prose2" dangerouslySetInnerHTML={{ __html: html }} />
}
