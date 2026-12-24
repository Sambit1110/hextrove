// "9:05 pm", but "09:05" where people use the 24-hour clock
const hour = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 ? 'numeric' : '2-digit'
/** A time of day, the way the visitor's own computer writes it. */
export const clock = (t: number, day = false) => new Date(t).toLocaleString(undefined, { hour, minute: '2-digit', ...(day && { weekday: 'short' }) })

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
