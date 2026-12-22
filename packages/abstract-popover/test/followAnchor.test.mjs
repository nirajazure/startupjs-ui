import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ANCHOR_EPSILON, PRESS_END_WAIT, anchorMoved, createAnchorFollower, watchPresses } from '../followAnchor.ts'

const AT = { x: 0, y: 0, pageX: 300, pageY: 200, width: 120, height: 40 }

// requestAnimationFrame, or timers, run by hand
function createQueue () {
  const pending = new Map()
  let nextId = 1
  return {
    pending,
    add: (run, ms) => {
      const id = nextId++
      pending.set(id, { run, ms })
      return id
    },
    remove: id => { pending.delete(id) },
    run () {
      const entries = [...pending.values()]
      pending.clear()
      for (const { run } of entries) run()
    }
  }
}

// A follower of an anchor whose place the test changes. `deferred`: a measure
// is answered by `answer()`, not at once (web answers after a timeout)
function createFollowed ({ deferred = false } = {}) {
  const frames = createQueue()
  const anchor = { current: { ...AT } }
  const waiting = []
  const moves = []
  const counts = { measures: 0 }
  const follower = createAnchorFollower({
    measure: done => {
      counts.measures++
      const answer = () => { done(anchor.current && { ...anchor.current }) }
      if (deferred) waiting.push(answer)
      else answer()
    },
    onMove: next => { moves.push(next) },
    schedule: frames.add,
    cancel: frames.remove
  })
  return {
    follower,
    frames,
    anchor,
    moves,
    counts,
    answer () {
      for (const run of waiting.splice(0)) run()
    }
  }
}

test('anchorMoved: a move or a resize past the epsilon, not jitter', () => {
  assert.equal(anchorMoved(AT, { ...AT }), false)
  for (const key of ['pageX', 'pageY', 'width', 'height']) {
    assert.equal(anchorMoved(AT, { ...AT, [key]: AT[key] + ANCHOR_EPSILON }), false, `${key} at the epsilon`)
    assert.equal(anchorMoved(AT, { ...AT, [key]: AT[key] + ANCHOR_EPSILON + 0.1 }), true, `${key} past it`)
    assert.equal(anchorMoved(AT, { ...AT, [key]: AT[key] - 96 }), true, `${key} back`)
  }
  assert.equal(anchorMoved(AT, { ...AT, x: 40, y: 12 }), false, 'its place in its parent does not count')
  assert.equal(anchorMoved(AT, { ...AT, pageY: 210 }, 20), false, 'an epsilon of its own')
})

test('anchorMoved: the first measure is a move, a measure without numbers is not', () => {
  assert.equal(anchorMoved(null, AT), true)
  assert.equal(anchorMoved(undefined, AT), true)
  assert.equal(anchorMoved(AT, null), false)
  assert.equal(anchorMoved(AT, undefined), false)
  assert.equal(anchorMoved(AT, { ...AT, pageY: undefined }), false)
  assert.equal(anchorMoved(null, { ...AT, width: NaN }), false)
})

test('follower: one measure per frame, and a move only when the anchor moved', () => {
  const { follower, frames, anchor, moves, counts } = createFollowed()
  follower.start({ ...AT })
  assert.equal(counts.measures, 0, 'none before the first frame')
  frames.run()
  frames.run()
  assert.equal(counts.measures, 2)
  assert.deepEqual(moves, [])

  anchor.current = { ...AT, pageY: 104 }
  frames.run()
  frames.run()
  assert.deepEqual(moves, [{ ...AT, pageY: 104 }], 'once, then compared with the new place')
  anchor.current = { ...AT, pageY: 104.3 }
  frames.run()
  assert.equal(moves.length, 1, 'jitter')
  assert.equal(frames.pending.size, 1, 'still following')
})

test('follower: started without a place, it moves to the first measure', () => {
  const { follower, frames, moves } = createFollowed()
  follower.start()
  frames.run()
  assert.deepEqual(moves, [AT])
})

test('follower: an anchor that cannot be measured is no move, and it keeps trying', () => {
  const { follower, frames, anchor, moves } = createFollowed()
  follower.start({ ...AT })
  anchor.current = null
  frames.run()
  assert.deepEqual(moves, [])
  anchor.current = { ...AT, pageX: 310 }
  frames.run()
  assert.deepEqual(moves, [{ ...AT, pageX: 310 }])
})

test('follower: stop cancels the waiting frame; start follows again, in one loop', () => {
  const { follower, frames, anchor, moves, counts } = createFollowed()
  follower.start({ ...AT })
  follower.start({ ...AT })
  assert.equal(frames.pending.size, 1, 'a second start adds no loop')
  follower.stop()
  assert.equal(frames.pending.size, 0)
  follower.stop()
  anchor.current = { ...AT, pageY: 0 }
  frames.run()
  assert.equal(counts.measures, 0)

  follower.start({ ...AT })
  frames.run()
  assert.deepEqual(moves, [{ ...AT, pageY: 0 }])
})

test('follower: an answer that comes after stop moves nothing and asks for no frame', () => {
  const { follower, frames, anchor, moves, counts, answer } = createFollowed({ deferred: true })
  follower.start({ ...AT })
  frames.run()
  assert.equal(counts.measures, 1)
  assert.equal(frames.pending.size, 0, 'the next frame waits for the answer')
  follower.stop()
  anchor.current = { ...AT, pageY: 0 }
  answer()
  assert.deepEqual(moves, [])
  assert.equal(frames.pending.size, 0)
})

test('follower: an answer to a measure of before a restart leaves one loop', () => {
  const { follower, frames, answer } = createFollowed({ deferred: true })
  follower.start({ ...AT })
  frames.run()
  follower.stop()
  follower.start({ ...AT })
  assert.equal(frames.pending.size, 1)
  answer()
  assert.equal(frames.pending.size, 1)
})

test('follower: while held it stays put, then goes to where the anchor is', () => {
  const { follower, frames, anchor, moves, counts } = createFollowed()
  follower.start({ ...AT })
  follower.hold(true)
  anchor.current = { ...AT, pageY: 296 }
  frames.run()
  frames.run()
  assert.equal(counts.measures, 0)
  assert.deepEqual(moves, [])
  anchor.current = { ...AT, pageY: 320 }
  follower.hold(false)
  assert.deepEqual(moves, [], 'not before the next frame')
  frames.run()
  assert.deepEqual(moves, [{ ...AT, pageY: 320 }])
})

test('follower: an answer on its way when a hold starts moves nothing', () => {
  const { follower, frames, anchor, moves, counts, answer } = createFollowed({ deferred: true })
  follower.start({ ...AT })
  frames.run()
  follower.hold(true)
  anchor.current = { ...AT, pageY: 296 }
  answer()
  assert.deepEqual(moves, [])
  follower.hold(false)
  frames.run()
  assert.equal(counts.measures, 2, 'measured again')
  answer()
  assert.deepEqual(moves, [{ ...AT, pageY: 296 }])
})

test('follower: uses the browser\'s animation frames by default', t => {
  const frames = createQueue()
  const { requestAnimationFrame, cancelAnimationFrame } = globalThis
  t.after(() => { Object.assign(globalThis, { requestAnimationFrame, cancelAnimationFrame }) })
  Object.assign(globalThis, { requestAnimationFrame: frames.add, cancelAnimationFrame: frames.remove })
  const moves = []
  const follower = createAnchorFollower({ measure: done => { done(AT) }, onMove: next => { moves.push(next) } })
  follower.start()
  frames.run()
  assert.deepEqual(moves, [AT])
  assert.equal(frames.pending.size, 1)
  follower.stop()
  assert.equal(frames.pending.size, 0)
})

const INSIDE = { inside: true }
const OUTSIDE = { inside: false }

// watchPresses on a window whose events the test fires
function createWatched (options) {
  const listeners = new Map()
  const presses = []
  const stop = watchPresses({
    target: {
      addEventListener (type, listener, capture) {
        assert.equal(capture, true, `${type} in the capture phase`)
        listeners.set(type, listener)
      },
      removeEventListener (type, listener, capture) {
        assert.equal(capture, true, `${type} in the capture phase`)
        if (listeners.get(type) === listener) listeners.delete(type)
      }
    },
    isInside: node => !!node?.inside,
    onPress: pressing => { presses.push(pressing) },
    ...options
  })
  return {
    listeners,
    presses,
    stop,
    fire: (type, target) => { listeners.get(type)?.({ type, target }) }
  }
}

function createWatchedWithTimers () {
  const timers = createQueue()
  return { timers, ...createWatched({ setTimer: timers.add, clearTimer: timers.remove }) }
}

test('watchPresses: a press in the popover lasts from its pointer down to its click', () => {
  const { timers, presses, fire } = createWatchedWithTimers()
  fire('pointerdown', INSIDE)
  fire('pointerup', INSIDE)
  assert.deepEqual(presses, [true], 'still on after the pointer is up')
  assert.deepEqual([...timers.pending.values()].map(({ ms }) => ms), [PRESS_END_WAIT])
  fire('click', INSIDE)
  assert.deepEqual(presses, [true, false])
  assert.equal(timers.pending.size, 0)
  fire('click', INSIDE)
  assert.deepEqual(presses, [true, false], 'ended once')
})

test('watchPresses: a press outside the popover is not one', () => {
  const { timers, presses, fire } = createWatchedWithTimers()
  fire('pointerdown', OUTSIDE)
  fire('pointerup', OUTSIDE)
  fire('click', OUTSIDE)
  fire('pointercancel', null)
  assert.deepEqual(presses, [])
  assert.equal(timers.pending.size, 0)
})

test('watchPresses: a cancel ends the press at once', () => {
  const { presses, fire } = createWatchedWithTimers()
  fire('pointerdown', INSIDE)
  fire('pointercancel', INSIDE)
  assert.deepEqual(presses, [true, false])
})

test('watchPresses: with no click the press ends after a wait; a new press drops the wait', () => {
  const { timers, presses, fire } = createWatchedWithTimers()
  fire('pointerdown', INSIDE)
  fire('pointerup', INSIDE)
  fire('pointerup', INSIDE)
  assert.equal(timers.pending.size, 1, 'one wait')
  fire('pointerdown', INSIDE)
  assert.equal(timers.pending.size, 0)
  assert.deepEqual(presses, [true], 'the same press goes on')
  fire('pointerup', INSIDE)
  timers.run()
  assert.deepEqual(presses, [true, false])
})

test('watchPresses: stop removes its listeners and its wait', () => {
  const { timers, listeners, presses, fire, stop } = createWatchedWithTimers()
  assert.deepEqual([...listeners.keys()], ['pointerdown', 'pointerup', 'pointercancel', 'click'])
  fire('pointerdown', INSIDE)
  fire('pointerup', INSIDE)
  stop()
  assert.equal(listeners.size, 0)
  assert.equal(timers.pending.size, 0)
  assert.deepEqual(presses, [true])
})

test('watchPresses: uses timeouts by default', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { presses, fire } = createWatched()
  fire('pointerdown', INSIDE)
  fire('pointerup', INSIDE)
  fire('click', INSIDE)
  fire('pointerdown', INSIDE)
  fire('pointerup', INSIDE)
  t.mock.timers.tick(PRESS_END_WAIT - 1)
  assert.deepEqual(presses, [true, false, true])
  t.mock.timers.tick(1)
  assert.deepEqual(presses, [true, false, true, false])
})
