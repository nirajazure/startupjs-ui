import { test } from 'node:test'
import assert from 'node:assert/strict'
import { closeCompleted } from '../helpers/closeCompleted.ts'

function track () {
  const calls = []
  return {
    calls,
    unmount: () => { calls.push('unmount') },
    onCloseComplete: finished => { calls.push(['onCloseComplete', finished]) }
  }
}

test('closeCompleted: a close that finished unmounts the popover, then tells the owner', () => {
  const { calls, unmount, onCloseComplete } = track()
  assert.equal(closeCompleted({ finished: true, unmount, onCloseComplete }), true)
  assert.deepEqual(calls, ['unmount', ['onCloseComplete', true]])
})

test('closeCompleted: a close with no `finished` unmounts it', () => {
  const { calls, unmount, onCloseComplete } = track()
  assert.equal(closeCompleted({ unmount, onCloseComplete }), true)
  assert.deepEqual(calls, ['unmount', ['onCloseComplete', undefined]])
})

test('closeCompleted: a close stopped by a reopen keeps it mounted and still tells the owner, with finished false', () => {
  const { calls, unmount, onCloseComplete } = track()
  assert.equal(closeCompleted({ finished: false, unmount, onCloseComplete }), false)
  assert.deepEqual(calls, [['onCloseComplete', false]])
})

test('closeCompleted: no owner callback', () => {
  const { calls, unmount } = track()
  assert.equal(closeCompleted({ finished: true, unmount }), true)
  assert.equal(closeCompleted({ finished: false, unmount }), false)
  assert.deepEqual(calls, ['unmount'])
})
