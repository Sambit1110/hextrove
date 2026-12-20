/** A time in the form <input type="datetime-local"> wants, in the visitor's own time zone. */
export function toLocalInput(t: number): string {
  const d = new Date(t)
  const two = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`
}

/** A day from now, on the hour. */
export function defaultDeadline(now = Date.now()): number {
  const d = new Date(now + 24 * 3_600_000)
  d.setMinutes(0, 0, 0)
  return d.getTime()
}
