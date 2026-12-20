import { useCallback, useEffect, useRef, useState } from 'react'
import type { Action, RoomView } from '../../worker/src/model'

/** Where the rooms live. In development Vite passes these paths on to the local Worker. */
const BASE: string = (import.meta.env.VITE_TEAM_API ?? '').replace(/\/$/, '')
/** False on a site that was published without the rooms behind it. */
export const ROOMS_OPEN = !!BASE || import.meta.env.DEV
export const MCP_URL = `${BASE || location.origin}/mcp`

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function call<T>(method: string, path: string, key?: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { ...(key && { Authorization: `Bearer ${key}` }), ...(body !== undefined && { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Can’t reach Hextrove. Check your internet connection and try again.', 0)
  }
  const data = await res.json().catch(() => null) as (T & { error?: string }) | null
  if (!res.ok || !data) throw new ApiError(data?.error ?? 'Something went wrong. Please try again.', res.status)
  return data
}

export interface Me { name: string; skills: string; agent: string }
export interface Joined { key: string; invite: string }

export const startRoom = (room: { name: string; event: string; brief: string; endsAt: number }, me: Me) =>
  call<Joined>('POST', '/api/rooms', undefined, { room, me })
export const joinRoom = (invite: string, me: Me) => call<Joined>('POST', '/api/join', undefined, { invite, me })
export const deleteRoom = (key: string) => call<{ deleted: true }>('DELETE', '/api/room', key)

/* ------------------------------------------------------------------ keys kept in this browser */

export interface SavedRoom { key: string; name: string }
const STORE = 'hx-rooms'

export const roomIdOf = (keyOrInvite: string) => keyOrInvite.replace(/^hx_/, '').slice(0, 12)

export function savedRooms(): SavedRoom[] {
  try {
    const xs: unknown = JSON.parse(localStorage.getItem(STORE) ?? '[]')
    return Array.isArray(xs) ? xs.filter((x): x is SavedRoom => typeof x?.key === 'string' && typeof x?.name === 'string') : []
  } catch { return [] }
}
/** Newest first, so opening /team/ goes back to the room you used last. */
export function saveRoom(r: SavedRoom) {
  try { localStorage.setItem(STORE, JSON.stringify([r, ...savedRooms().filter((x) => x.key !== r.key)].slice(0, 12))) } catch { /* private window */ }
}
export function dropRoom(key: string) {
  try { localStorage.setItem(STORE, JSON.stringify(savedRooms().filter((x) => x.key !== key))) } catch { /* private window */ }
}

export const inviteLink = (invite: string) => `${location.origin}/team/#join=${invite}`
export const deviceLink = (key: string) => `${location.origin}/team/#key=${key}`

/* ------------------------------------------------------------------ the live room */

export type Act = (a: Action) => Promise<boolean>
export interface Live {
  view: RoomView | null
  online: boolean
  /** Why the room can't be shown at all. */
  gone: string | null
  error: string | null
  clearError(): void
  act: Act
  draftPlan(): Promise<boolean>
}

const GONE: Record<number, string> = {
  4001: 'You are no longer in this room. If that’s a mistake, ask your team for a new invite link.',
  4004: 'This room was deleted.',
}

export function useRoom(key: string): Live {
  const [view, setView] = useState<RoomView | null>(null)
  const [online, setOnline] = useState(true)
  const [gone, setGone] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // answers and live updates can overtake each other: only ever move forward
  const show = useCallback((v: RoomView) => setView((cur) => (cur && cur.room.version > v.room.version ? cur : v)), [])

  useEffect(() => {
    let ws: WebSocket | null = null
    let stopped = false
    let tries = 0
    let retry = 0
    let beat = 0

    const open = () => {
      const url = new URL(`${BASE}/api/live`, location.href)
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
      let answered = true
      ws = new WebSocket(url, ['hextrove', key])
      ws.onmessage = (e) => {
        answered = true
        if (e.data === 'pong') return
        const why = /^gone:(\d+)$/.exec(e.data as string)
        if (why) { stopped = true; setGone(GONE[Number(why[1])] ?? GONE[4004]); return }
        tries = 0
        setOnline(true)
        show(JSON.parse(e.data as string) as RoomView)
      }
      ws.onclose = async (e) => {
        window.clearInterval(beat)
        if (stopped) return
        if (GONE[e.code]) { setGone(GONE[e.code]); return }
        // a refused connection looks like any other failure here, so ask plainly
        try {
          show(await call<RoomView>('POST', '/api/act', key, { type: 'view' }))
        } catch (err) {
          if (stopped) return
          if (err instanceof ApiError && err.status === 401) { setGone(err.message); return }
          setOnline(false)
        }
        if (!stopped) retry = window.setTimeout(open, Math.min(20_000, 800 * 2 ** tries++) * (0.7 + Math.random() * 0.6))
      }
      ws.onopen = () => {
        beat = window.setInterval(() => {
          // no answer to the last ping: the line is dead even if the browser hasn't noticed
          if (!answered) { ws?.close(); return }
          answered = false
          ws?.send('ping')
        }, 25_000)
      }
    }
    const wake = () => { if (!document.hidden && ws?.readyState === WebSocket.CLOSED && !stopped) { window.clearTimeout(retry); tries = 0; open() } }
    open()
    window.addEventListener('online', wake)
    document.addEventListener('visibilitychange', wake)
    return () => {
      stopped = true
      window.clearTimeout(retry)
      window.clearInterval(beat)
      window.removeEventListener('online', wake)
      document.removeEventListener('visibilitychange', wake)
      ws?.close()
    }
  }, [key, show])

  const run = useCallback(async (path: string, body: unknown) => {
    setError(null)
    try {
      show(await call<RoomView>('POST', path, key, body))
      return true
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setGone(e.message)
      else setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.')
      return false
    }
  }, [key, show])

  const act = useCallback<Act>((a) => run('/api/act', a), [run])
  const draftPlan = useCallback(() => run('/api/plan', {}), [run])
  const clearError = useCallback(() => setError(null), [])
  return { view, online, gone, error, clearError, act, draftPlan }
}

/** The current time, refreshed often enough for a countdown in minutes. */
export function useNow(every = 15_000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), every)
    return () => window.clearInterval(t)
  }, [every])
  return now
}

export function useCopy() {
  const [copied, setCopied] = useState<string | null>(null)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const copy = async (text: string, id = text) => {
    try { await navigator.clipboard.writeText(text) } catch { return }
    setCopied(id)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(null), 1800)
  }
  return { copied, copy }
}
