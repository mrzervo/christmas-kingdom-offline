// The phone does not need every ride frame decoded while looking at the mantel.
// Wait for data on all assets. Only pre-decode the opening set. Other images
// stay under the browser's own decode/eviction policy until their first draw.
export const openingArt = (id: string) =>
  /^(globe|fireside(Tall|Wide)|orbit\d+|locomotive\d+|host0[0-4]|santa[01]|person3|knit(Left|Right)|starpass)$/.test(
    id,
  )
type Entry = [string, string]
export async function loadGallery(
  files: Entry[],
  signal: AbortSignal,
  load: (url: string, warm: boolean, signal: AbortSignal) => Promise<HTMLImageElement>,
  progress: (n: number) => void,
  limit = 8,
) {
  const items = new Map<string, HTMLImageElement>()
  let next = 0,
    failed = false
  async function worker() {
    while (!failed && !signal.aborted && next < files.length) {
      const [id, url] = files[next++]
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const image = await load(url, openingArt(id), signal)
          if (failed || signal.aborted) return
          items.set(id, image)
          progress(items.size)
          break
        } catch (error) {
          if (signal.aborted || failed) return
          if (attempt) {
            failed = true
            throw error
          }
        }
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(files.length, limit) }, worker))
  if (signal.aborted) throw new DOMException('Cancelled', 'AbortError')
  return items
}
export async function loadImage(url: string, warm: boolean, signal: AbortSignal) {
  const image = new Image()
  await new Promise<void>((resolve, reject) => {
    let done = false
    const end = (ok: boolean) => {
      if (done) return
      done = true
      window.clearTimeout(timeout)
      image.onload = image.onerror = null
      signal.removeEventListener('abort', abort)
      if (ok) resolve()
      else {
        image.removeAttribute('src')
        reject(Error('Image unavailable'))
      }
    }
    const abort = () => end(false)
    const timeout = window.setTimeout(abort, 20000)
    if (signal.aborted) return abort()
    signal.addEventListener('abort', abort, { once: true })
    image.onload = () => end(image.naturalWidth > 0 && image.naturalHeight > 0)
    image.onerror = abort
    image.src = url
  })
  if (warm && !signal.aborted) await image.decode()
  return image
}
