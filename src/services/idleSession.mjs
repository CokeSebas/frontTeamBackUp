export const idleLimit = 3 * 60 * 60 * 1000

export function monitorSession({ key, renew, expire, events = window, storage = localStorage, now = Date.now }) {
  let deadlineTimer, renewalTimer
  let stopped = false
  let pending = false
  let dirty = false
  let lastAttempt = 0
  const inputs = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'input']
  const checks = ['focus', 'pageshow', 'storage', 'visibilitychange']

  function check() {
    if (stopped) return false
    const remaining = Number(storage.getItem(key)) + idleLimit - now()
    if (!(remaining > 0) || remaining > idleLimit) {
      stop()
      expire()
      return false
    }
    clearTimeout(deadlineTimer)
    deadlineTimer = setTimeout(check, remaining)
    return true
  }

  function schedule() {
    if (pending || renewalTimer || stopped) return
    renewalTimer = setTimeout(refresh, Math.max(1000, lastAttempt + 30000 - now()))
  }

  async function refresh() {
    renewalTimer = null
    if (!check()) return
    pending = true
    dirty = false
    lastAttempt = now()
    try {
      await renew()
    } catch (error) {
      if (!stopped && error.response?.status === 401) {
        stop()
        expire()
      } else {
        dirty = true
      }
    } finally {
      pending = false
      if (dirty) schedule()
    }
  }

  function activity(event) {
    if (event.isTrusted === false || stopped) return
    const time = now()
    const previous = Number(storage.getItem(key))
    if ((time - previous >= 0 && time - previous < 250) || !check()) return
    storage.setItem(key, String(time))
    dirty = true
    schedule()
  }

  function stop() {
    stopped = true
    clearTimeout(deadlineTimer)
    clearTimeout(renewalTimer)
    inputs.forEach(type => events.removeEventListener(type, activity, true))
    checks.forEach(type => events.removeEventListener(type, check, true))
  }

  inputs.forEach(type => events.addEventListener(type, activity, { capture: true, passive: true }))
  checks.forEach(type => events.addEventListener(type, check, true))
  check()
  return stop
}
