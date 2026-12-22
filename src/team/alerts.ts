import { useCallback, useEffect, useRef, useState } from 'react'
import { lastMessage, unseen, type Message, type Room, type RoomView } from '../../worker/src/model'

const SEEN = 'hx-seen'
const NOTIFY = 'hx-notify'

const read = (): Record<string, number> => {
  try { const x: unknown = JSON.parse(localStorage.getItem(SEEN) ?? '{}'); return x && typeof x === 'object' ? x as Record<string, number> : {} } catch { return {} }
}
const store = (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* private window */ } }
const load = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }

const newest = (m: Message, you: string) => [...m.replies].reverse().find((r) => r.by.memberId !== you) ?? m

/** False when this browser can't, such as Chrome on Android and Safari on iPhone. */
function notify(room: Pick<Room, 'id' | 'name'>, body: string): boolean {
  try {
    const n = new Notification(room.name, { body, tag: room.id, icon: '/favicon.svg' })
    n.onclick = () => { window.focus(); n.close() }
    return true
  } catch { return false }
}

export interface Alerts {
  /** Messages for you that you haven't looked at. */
  count: number
  /** Messages newer than this get a "New" mark while you're reading. */
  since: number
  /** Put this on the list of messages: they count as seen once it has been on screen for a moment. */
  ref(el: HTMLElement | null): void
  notifying: 'on' | 'off' | 'blocked' | 'unsupported'
  setNotifying(on: boolean): Promise<void>
}

/** New messages in the tab's title, and as notifications if you ask for them. */
export function useAlerts(view: RoomView | null): Alerts {
  const room = view?.room
  const id = room?.id
  const you = view?.you ?? ''
  const last = room ? lastMessage(room) : 0
  const [seen, setSeen] = useState<number | null>(null)
  const [since, setSince] = useState(0)
  const [el, ref] = useState<HTMLElement | null>(null)
  const [notifying, setState] = useState<Alerts['notifying']>(() =>
    !('Notification' in window) ? 'unsupported' : Notification.permission === 'denied' ? 'blocked' : Notification.permission === 'granted' && load(NOTIFY) === 'on' ? 'on' : 'off')
  const told = useRef(0)

  // the first time this browser opens a room, what's already there isn't news
  if (id && seen === null) {
    const from = read()[id] ?? last
    setSeen(from)
    setSince(from)
  }

  // kept from the first visit on, or a reload would count unread messages as old
  useEffect(() => {
    if (id && seen !== null && read()[id] === undefined) store(SEEN, JSON.stringify({ ...read(), [id]: seen }))
  }, [id, seen])

  const count = room && seen !== null ? unseen(room, you, seen).length : 0

  useEffect(() => {
    if (!el || !id || !count) return
    let timer = 0
    let onScreen = false
    const check = () => {
      window.clearTimeout(timer)
      if (onScreen && !document.hidden) timer = window.setTimeout(() => { setSeen(last); store(SEEN, JSON.stringify({ ...read(), [id]: last })) }, 1500)
    }
    const watch = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; check() })
    watch.observe(el)
    document.addEventListener('visibilitychange', check)
    return () => { window.clearTimeout(timer); watch.disconnect(); document.removeEventListener('visibilitychange', check) }
  }, [el, id, count, last])

  // "New" marks stay while you read and go once you've left and come back
  useEffect(() => {
    const on = () => { if (document.hidden && seen !== null) setSince(seen) }
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [seen])

  useEffect(() => {
    if (!room || seen === null) return
    const from = Math.max(told.current, seen)
    told.current = Math.max(told.current, last)
    if (notifying !== 'on' || !document.hidden) return
    const fresh = unseen(room, you, from)
    if (!fresh.length) return
    const m = fresh[fresh.length - 1]
    const x = newest(m, you)
    const who = room.members.find((p) => p.id === x.by.memberId)?.name ?? 'Someone'
    notify(room, fresh.length > 1 ? `${fresh.length} new messages` : `${who}${x.by.via === 'agent' ? '’s agent' : ''}: ${x.text.slice(0, 140)}`)
  }, [room, you, last, seen, notifying])

  const setNotifying = useCallback(async (on: boolean) => {
    if (!on) { store(NOTIFY, 'off'); setState('off'); return }
    const answer = await Notification.requestPermission()
    if (answer !== 'granted') { setState(answer === 'denied' ? 'blocked' : 'off'); return }
    // the only way to find out whether this browser really shows them is to try
    if (!notify({ id: 'hextrove', name: 'Hextrove' }, 'You’ll hear about new messages here.')) { setState('unsupported'); return }
    store(NOTIFY, 'on')
    setState('on')
  }, [])

  return { count, since, ref, notifying, setNotifying }
}
