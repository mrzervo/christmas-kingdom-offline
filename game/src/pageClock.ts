// Count reading time only when the recipient can actually see the page.
export function afterVisibleTime(
  ms: number,
  run: () => void,
  page: Pick<Document, 'hidden' | 'addEventListener' | 'removeEventListener'> = document,
  clock = () => performance.now(),
  timers: Pick<Window, 'setTimeout' | 'clearTimeout'> = window,
) {
  let remaining = ms,
    since = 0,
    timer: number | undefined
  const cancel = () => {
    if (timer === undefined) return
    timers.clearTimeout(timer)
    timer = undefined
    remaining = Math.max(0, remaining - (clock() - since))
  }
  const dispose = () => {
    cancel()
    page.removeEventListener('visibilitychange', sync)
  }
  const sync = () => {
    if (page.hidden) {
      cancel()
      return
    }
    if (timer !== undefined) return
    since = clock()
    timer = timers.setTimeout(() => {
      if (page.hidden) {
        cancel()
        return
      }
      dispose()
      run()
    }, remaining)
  }
  page.addEventListener('visibilitychange', sync)
  sync()
  return dispose
}
