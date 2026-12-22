import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import matcher from '@cssxjs/runtime/matcher'

const { styl } = createRequire(import.meta.url)('@cssxjs/loaders/compilers')
const FILE = fileURLToPath(new URL('../index.cssx.styl', import.meta.url))
const SOURCE = readFileSync(FILE, 'utf8')

// The switch's styles, compiled as an app's bundler compiles them, with the
// app's `$UI.Checkbox` theme when given
function compile (theme = '') {
  const ui = theme && `$UI = merge($UI, { Checkbox: { ${theme} } }, true)\n`
  return JSON.parse(styl(ui + SOURCE, FILE, { platform: 'web' }))
}

// What an element of the switch gets for its class and modifiers, less
// specific selectors first
function styleOf (styles, name, { checked = false, error = false } = {}) {
  return Object.assign({}, ...matcher([name, { checked, error }], styles).flat(Infinity))
}

const RING_THEME = `
  switchErrorBg: #fff,
  switchRingWidth: 1.5px,
  switchRingColor: #71717a,
  switchErrorRingColor: #dc2626,
  switch: { circleBg: #71717a, circleBgError: #dc2626, circleBgChecked: #fff }
`

test('by default an off switch has no visible ring, with or without an error', () => {
  const styles = compile()
  assert.equal(styleOf(styles, 'switch-bg').boxShadow, 'inset 0 0 0 0 transparent')
  assert.equal(styleOf(styles, 'switch-bg', { error: true }).boxShadow, 'inset 0 0 0 0 transparent')
})

test('by default an error changes the track\'s color and keeps the bullet\'s', () => {
  const styles = compile()
  assert.equal(styleOf(styles, 'switch').backgroundColor, 'var(--Checkbox-switchBg)')
  assert.equal(styleOf(styles, 'switch', { error: true }).backgroundColor, 'var(--color-bg-error)')
  assert.equal(styleOf(styles, 'switch-circle').backgroundColor, 'var(--Checkbox-switchBulletBg)')
  assert.equal(styleOf(styles, 'switch-circle', { error: true }).backgroundColor, 'var(--Checkbox-switchBulletBg)')
})

test('a theme gives the off switch a ring inside its track, which keeps its size', () => {
  const styles = compile(RING_THEME)
  const track = styleOf(styles, 'switch-bg')
  assert.equal(track.boxShadow, 'inset 0 0 0 1.5px #71717a')
  assert.equal(track.borderWidth, undefined)
  assert.equal(styleOf(styles, 'switch').width, styleOf(compile(), 'switch').width)
  assert.equal(styleOf(styles, 'switch').height, styleOf(compile(), 'switch').height)
  assert.equal(styleOf(styles, 'switch-circle').backgroundColor, '#71717a')
})

test('a theme colors the ring, the track and the bullet of an off switch with an error', () => {
  const styles = compile(RING_THEME)
  assert.equal(styleOf(styles, 'switch-bg', { error: true }).boxShadow, 'inset 0 0 0 1.5px #dc2626')
  assert.equal(styleOf(styles, 'switch', { error: true }).backgroundColor, '#fff')
  assert.equal(styleOf(styles, 'switch-circle', { error: true }).backgroundColor, '#dc2626')
})

test('a checked switch has no ring and keeps its own colors, also with an error', () => {
  const styles = compile(RING_THEME)
  for (const error of [false, true]) {
    const state = { checked: true, error }
    assert.equal(styleOf(styles, 'switch-bg', state).boxShadow, 'none', `error: ${error}`)
    assert.equal(styleOf(styles, 'switch', state).backgroundColor, 'var(--color-bg-primary)', `error: ${error}`)
    assert.equal(styleOf(styles, 'switch-circle', state).backgroundColor, '#fff', `error: ${error}`)
  }
})
