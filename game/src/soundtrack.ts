import type { Song, Wish } from './url.ts'
export type LocalTrack = { file: Blob; name: string; seconds: number }
export type TrackChoice = Song | 'recording' | 'starsTrack' | 'custom'
export function themeKey(w: Wish, enabled = !!w.recording): TrackChoice {
  if (!enabled) return w.song
  if (w.custom) return w.mp3 ? 'custom' : w.song
  return w.starsTrack ? 'starsTrack' : 'recording'
}
export function chooseTheme(w: Wish, choice: TrackChoice): Wish {
  const recording = choice === 'recording' || choice === 'starsTrack' || choice === 'custom'
  if (choice === 'custom' && !w.mp3) return w
  return {
    ...w,
    session: undefined,
    recording,
    starsTrack: choice === 'starsTrack',
    custom: choice === 'custom',
    song: recording ? 'carol' : choice,
  }
}
