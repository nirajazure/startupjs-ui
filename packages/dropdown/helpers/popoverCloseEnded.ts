// The end of the popover menu's close. react-native's Animated runs an
// animation's end callback when the animation is stopped too, with `finished`
// false, and the popover stops its close animation when it starts the close
// again or when the menu opens again. Only a close that finished closes the
// dropdown (`close`: hide it, focus back to the trigger, onDismiss): a
// restarted close ends again later, and a reopened menu is open. Closing on a
// stopped one would move the focus before the close is over, and close a menu
// reopened in the time left. Returns true when it closed.
export function popoverCloseEnded ({ finished, close }: {
  finished?: boolean
  close: () => void
}): boolean {
  if (finished === false) return false
  close()
  return true
}
