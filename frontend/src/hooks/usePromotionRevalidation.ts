import { useEffect, useRef } from 'react'

/** Schedules a fresh server read at the next promotion boundary. The browser
 * only uses the server-provided delay as a timer; offer validity is never
 * decided locally. */
export function usePromotionRevalidation(
  delays: Array<number | null | undefined>,
  onRevalidate: () => void,
  enabled = true,
) {
  const callbackRef = useRef(onRevalidate)
  useEffect(() => {
    callbackRef.current = onRevalidate
  }, [onRevalidate])
  const nextDelay = delays.reduce<number | null>((smallest, delay) => {
    if (typeof delay !== 'number' || !Number.isFinite(delay) || delay <= 0) return smallest
    return smallest === null ? delay : Math.min(smallest, delay)
  }, null)

  useEffect(() => {
    if (!enabled || nextDelay === null) return
    const requestedAt = performance.now()
    let fired = false
    const refresh = () => {
      if (fired) return
      fired = true
      callbackRef.current()
    }
    const timeout = window.setTimeout(refresh, nextDelay)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && performance.now() - requestedAt >= nextDelay) {
        refresh()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.clearTimeout(timeout)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [enabled, nextDelay])
}
