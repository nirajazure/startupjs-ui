// What the popover does when its close animation ends. react-native's
// Animated runs an animation's end callback when the animation is stopped
// too, with `finished` false, and a reopen during the close stops the close
// animation. A close stopped that way leaves the popover mounted: `visible`
// is true again, and the effect that mounts it, keyed by `visible`, does not
// run again, so unmounting it there would leave the reopened popover hidden
// until it is closed and opened once more. `onCloseComplete` is called either
// way, with `finished`. Returns true when it unmounted.
export function closeCompleted ({ finished, unmount, onCloseComplete }: {
  finished?: boolean
  unmount: () => void
  onCloseComplete?: (finished?: boolean) => void
}): boolean {
  const done = finished !== false
  if (done) unmount()
  onCloseComplete?.(finished)
  return done
}
