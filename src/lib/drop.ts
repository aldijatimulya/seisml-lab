/** Menyimpan file yang di-drop di Dashboard sampai lab Baca Data dibuka. */
let dropped: File | null = null
export const setDropped = (f: File) => { dropped = f }
export const takeDropped = () => { const f = dropped; if (f) setTimeout(() => { dropped = null }); return f }
