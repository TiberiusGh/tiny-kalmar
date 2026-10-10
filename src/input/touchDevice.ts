export function isTouchDevice() {
  if (new URLSearchParams(location.search).has('touch')) return true
  return window.matchMedia('(pointer: coarse)').matches
}
