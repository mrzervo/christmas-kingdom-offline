// Only the small interface sprites and scene thumbnails travel with the UI.
// Keep full-size backgrounds, ride sequences and music out of the startup bundle.
export function interfaceArt(file: string) {
  const path = file.replaceAll('\\', '/')
  if (/(?:^|\/)reels\/[^/]+\.webp$/i.test(path)) return true
  const key = path.match(/(?:^|\/)painted\/([^/]+)\.webp$/i)?.[1]
  return !!key && (
    /^(fatherChristmas|pip|holly|claus|chestnut|buttons|pebble|person\d+|dog\d+|neighbour-.+)$/.test(key) ||
    /^(hand-(?:base\d+|top\d+|bauble\d+|carrot)|plaything\d+|gift\d+|chime\d+)$/.test(key)
  )
}
