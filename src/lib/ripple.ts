/** Efek muka gelombang di titik yang diklik pada tombol dan tautan. */
window.addEventListener('pointerdown', (e: PointerEvent) => {
  if (!(e.target as Element).closest?.('a, button:not(:disabled), summary')) return
  for (let i = 0; i < 2; i++) {
    const d = document.createElement('span')
    d.className = 'wavefront'
    d.setAttribute('aria-hidden', 'true')
    d.style.left = `${e.clientX}px`
    d.style.top = `${e.clientY}px`
    document.body.appendChild(d)
    setTimeout(() => d.remove(), 900)
  }
})
export {}
