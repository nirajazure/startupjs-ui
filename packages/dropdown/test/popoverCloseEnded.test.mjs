import { test } from 'node:test'
import assert from 'node:assert/strict'
import { popoverCloseEnded } from '../helpers/popoverCloseEnded.ts'

test('popoverCloseEnded: a close that finished closes the dropdown', () => {
  let closes = 0
  assert.equal(popoverCloseEnded({ finished: true, close: () => { closes++ } }), true)
  assert.equal(closes, 1)
})

test('popoverCloseEnded: a close with no `finished` closes it (callers that don\'t pass it)', () => {
  let closes = 0
  assert.equal(popoverCloseEnded({ close: () => { closes++ } }), true)
  assert.equal(closes, 1)
})

test('popoverCloseEnded: a stopped close (restarted, or the menu reopened) leaves it open', () => {
  let closes = 0
  assert.equal(popoverCloseEnded({ finished: false, close: () => { closes++ } }), false)
  assert.equal(closes, 0)
})
