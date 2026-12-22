// Local stills from the actual 3D village, shared by the picker and map.
const frames = import.meta.glob('./reels/*.webp', { eager: true, import: 'default' }) as Record<string, string>
export const still = (key: string) => frames['./reels/' + key + '.webp']
