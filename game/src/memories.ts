import type { Wish } from './url.ts'
export const papers = {
  keepsake: 'North Pole Keepsake',
  royal: 'Royal North Pole',
  winter: 'Enchanted Winter',
  fireside: 'Fireside Christmas',
  aurora:'Midnight Aurora', ginger:'Gingerbread Wonderland', victorian:'Victorian Christmas', ivory:'White Christmas',
}
export type Design = keyof typeof papers
export type Photo = { src: string; caption: string; x: number; y: number }
export type Personal = { paper?: Design; photos?: Photo[]; favourite?: number; cover?: number; ink?: string }
export function design(name: string | null) {
  return name && Object.hasOwn(papers, name) ? (name as Design) : 'keepsake'
}
export const featured = (wish: Wish, cover = false) =>
  wish.photos?.[cover ? wish.cover || 0 : wish.favourite || 0] || wish.photos?.[0]
export const position = (p: Photo) => p.x + '% ' + p.y + '%'
export function printPhoto(
  c: CanvasRenderingContext2D,
  img: HTMLImageElement,
  p: Photo,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const scale = Math.max(w / img.width, h / img.height),
    width = w / scale,
    height = h / scale
  c.drawImage(
    img,
    ((img.width - width) * p.x) / 100,
    ((img.height - height) * p.y) / 100,
    width,
    height,
    x,
    y,
    w,
    h,
  )
}
