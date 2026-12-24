import { useCallback, useEffect, useRef, useState } from 'react'
import { makeKey, newSecret } from '../../worker/src/keys'
import type { Action, RoomView } from '../../worker/src/model'
import { BASE } from '@/lib/base'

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

export interface SavedRoom { key: string; name: string; event?: string; endsAt?: number }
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

/** Replaces your key and returns the new one. It's saved first: if the answer gets lost, the next visit opens with whichever works. */
export async function renewKey(old: SavedRoom): Promise<string> {
  const key = makeKey(roomIdOf(old.key), newSecret())
  saveRoom({ key, name: old.name })
  try {
    await call<{ changed: true }>('POST', '/api/key', old.key, { key })
  } catch (e) {
    if (e instanceof ApiError && e.status >= 400 && e.status < 500) dropRoom(key)
    throw e
  }
  dropRoom(old.key)
  return key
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
  4008: 'You have this room open in too many places. Close the ones you don’t need, then open it here again.',
  4009: 'Your personal link was replaced. Open the room with the new one.',
}
export const TOO_MANY = GONE[4008]
export const DELETED = GONE[4004]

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

function copyOldWay(text: string): boolean {
  const box = document.createElement('textarea')
  const from = document.activeElement
  box.value = text
  box.style.cssText = 'position:fixed;opacity:0'
  // everything outside an open dialog can't be selected
  const home = document.querySelector('dialog[open]') ?? document.body
  home.append(box)
  box.select()
  let ok = false
  try { ok = document.execCommand('copy') } catch { /* not allowed either */ }
  box.remove()
  if (from instanceof HTMLElement) from.focus({ preventScroll: true })
  return ok
}

export function useCopy() {
  const [copied, setCopied] = useState<string | null>(null)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const copy = async (text: string, id = text) => {
    try { await navigator.clipboard.writeText(text) } catch {
      // some apps open links in a browser of their own that refuses this, so fall back to the old way, then to showing the text
      if (!copyOldWay(text)) { window.prompt('Copy this:', text); return }
    }
    setCopied(id)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(null), 1800)
  }
  return { copied, copy }
}
