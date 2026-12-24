/** Moves the page to a part of the room. Short trips glide; long ones jump, because gliding past five screens only makes people wait. */
export function goTo(id: string, block: ScrollLogicalPosition = 'start') {
  const el = document.getElementById(id)
  if (!el) return
  const far = Math.abs(el.getBoundingClientRect().top) > innerHeight * 1.5
  const still = far || matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block })
}
