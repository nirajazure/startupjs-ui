// `followAnchor` keeps an open popover on its anchor when the anchor moves
// while it is open (a bar that moves up when a row above it hides). The
// Tether measures its anchor only when its own layout changes, so without
// this the popover stays where it opened.

export interface FollowedAnchorMeasures {
  x?: number
  y?: number
  width: number
  height: number
  pageX: number
  pageY: number
}

// how far (px) the anchor must move before the popover moves: sub-pixel
// jitter of a measure doesn't re-render it every frame
export const ANCHOR_EPSILON = 0.5

const KEYS = ['pageX', 'pageY', 'width', 'height'] as const

// whether the anchor moved (or changed size) by more than `epsilon` since
// `previous`. A measure without numbers (no anchor) is no move.
export function anchorMoved (
  previous: FollowedAnchorMeasures | null | undefined,
  next: FollowedAnchorMeasures | null | undefined,
  epsilon: number = ANCHOR_EPSILON
): boolean {
  if (!next || !KEYS.every(key => Number.isFinite(next[key]))) return false
  if (!previous) return true
  return KEYS.some(key => !(Math.abs(next[key] - previous[key]) <= epsilon))
}

export interface AnchorFollower {
  /** `anchor`: the measures the popover was placed by */
  start: (anchor?: FollowedAnchorMeasures | null) => void
  stop: () => void
  hold: (on: boolean) => void
}

// While started: one measure of the anchor per frame, `onMove(anchor)` when
// it moved. The next frame is asked for once the measure answered (one
// measure at a time; on web it answers after a timeout), so `stop` (a close,
// an unmount) cancels the waiting frame and an answer that comes after it
// does nothing. `hold(true)` (a press in the popover) skips the measures and
// drops an answer still on its way, so the popover stays put; `hold(false)`
// and the next frame move it to where the anchor is then.
// - measure(done): calls done({ pageX, pageY, width, height, ... }), or
//   done(null) when there is no anchor to measure
// - schedule(run) / cancel(id): requestAnimationFrame / cancelAnimationFrame
export function createAnchorFollower ({
  measure,
  onMove,
  epsilon = ANCHOR_EPSILON,
  schedule = run => requestAnimationFrame(run),
  cancel = id => { cancelAnimationFrame(id) }
}: {
  measure: (done: (anchor: FollowedAnchorMeasures | null) => void) => void
  onMove: (anchor: FollowedAnchorMeasures) => void
  epsilon?: number
  schedule?: (run: () => void) => any
  cancel?: (id: any) => void
}): AnchorFollower {
  let running = false
  let frame: any = null
  let last: FollowedAnchorMeasures | null = null
  let held = false

  function tick (): void {
    frame = null
    if (held) {
      frame = schedule(tick)
      return
    }
    measure(anchor => {
      if (!running) return
      // an answer to a measure asked before a press started moves nothing:
      // the first frame after the press measures again
      if (!held && anchor && anchorMoved(last, anchor, epsilon)) {
        last = anchor
        onMove(anchor)
      }
      if (running && frame === null) frame = schedule(tick)
    })
  }

  return {
    start (anchor) {
      last = anchor ?? null
      if (running) return
      running = true
      frame = schedule(tick)
    },
    stop () {
      running = false
      if (frame === null) return
      cancel(frame)
      frame = null
    },
    hold (on) {
      held = !!on
    }
  }
}

// how long a press waits, after its pointer is up, for the click that ends
// it: a touch's click comes after the touch ends, as an event of its own
export const PRESS_END_WAIT = 500

interface PressEventTarget {
  addEventListener: (type: string, listener: (event: any) => void, capture: boolean) => void
  removeEventListener: (type: string, listener: (event: any) => void, capture: boolean) => void
}

// A press that started in the popover: `onPress(true)` at its pointer down,
// `onPress(false)` once it ends: at its click, at a cancel (a touch that
// scrolls), or PRESS_END_WAIT after the pointer is up when no click comes (a
// long touch). React Native Web calls onPress from the browser's click, and
// the browser sends the click to the common ancestor of where the pointer went
// down and up, so a popover that moved in between would lose the press.
// Listens on `target` (the window) in the capture phase, before the press's
// own handlers; returns the function that stops listening.
// - isInside(node): whether the event's target is in the popover
export function watchPresses ({
  target,
  isInside,
  onPress,
  wait = PRESS_END_WAIT,
  setTimer = (run, ms) => setTimeout(run, ms),
  clearTimer = id => { clearTimeout(id) }
}: {
  target: PressEventTarget
  isInside: (node: any) => boolean
  onPress: (pressing: boolean) => void
  wait?: number
  setTimer?: (run: () => void, ms: number) => any
  clearTimer?: (id: any) => void
}): () => void {
  let pressing = false
  let timer: any = null

  function clearWait (): void {
    if (timer === null) return
    clearTimer(timer)
    timer = null
  }
  function end (): void {
    clearWait()
    if (!pressing) return
    pressing = false
    onPress(false)
  }
  function down (event: any): void {
    if (!isInside(event.target)) return
    clearWait()
    if (pressing) return
    pressing = true
    onPress(true)
  }
  function up (): void {
    if (pressing && timer === null) timer = setTimer(end, wait)
  }

  const listeners: [string, (event: any) => void][] = [
    ['pointerdown', down],
    ['pointerup', up],
    ['pointercancel', end],
    ['click', end]
  ]
  for (const [type, listener] of listeners) target.addEventListener(type, listener, true)
  return () => {
    for (const [type, listener] of listeners) target.removeEventListener(type, listener, true)
    clearWait()
    pressing = false
  }
}
