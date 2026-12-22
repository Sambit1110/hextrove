import { runInDurableObject } from 'cloudflare:test'
import { env, exports } from 'cloudflare:workers'
import { expect, it } from 'vitest'
import type { RoomView } from '../src/model'
import type { TeamRoom } from '../src/room'

const H = 3_600_000
const site = 'https://hextrove.pages.dev'
const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  exports.default.fetch(new Request(`https://api.test${path}`, { method: 'POST', body: JSON.stringify(body), headers }))
const total = async (what: string) => (await env.NUMBERS.prepare('SELECT coalesce(sum(n), 0) AS n FROM counts WHERE what = ?').bind(what).first<{ n: number }>())!.n
const key = (k: string) => ({ Authorization: `Bearer ${k}` })
const start = async () => (await post('/api/rooms', { room: { name: 'T', endsAt: Date.now() + 20 * H }, me: { name: 'Sam', agent: 'Codex' } })).json() as Promise<{ key: string; invite: string }>
const roomOf = (k: string) => env.ROOMS.getByName(k.split('_')[1]) as DurableObjectStub<TeamRoom>
const ping = (k: string) => post('/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' }, { ...key(k), 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' })

it('counts visits from our own site, and the link they came from', async () => {
  const before = await total('visit_home')
  expect((await post('/api/visit', { page: 'home', from: 'HackSprint' }, { Origin: site })).status).toBe(204)
  expect((await post('/api/visit', { page: 'home', from: '<b>x' }, { Origin: site })).status).toBe(204)
  await post('/api/visit', { page: 'home' }, { Origin: 'https://elsewhere.test' })
  expect(await total('visit_home')).toBe(before + 2)
  expect(await total('from_hacksprint')).toBe(1)
  expect((await post('/api/visit', { page: 'nope' }, { Origin: site })).status).toBe(400)
})

it('stops new link names from filling the table, but keeps counting known ones', async () => {
  const { count } = await import('../src/numbers')
  for (let i = 0; i < 60; i++) await count(env, `from_x${i}`)
  await count(env, 'from_x0')
  const { n } = (await env.NUMBERS.prepare(`SELECT count(*) AS n FROM counts WHERE what LIKE 'from%'`).first<{ n: number }>())!
  expect(n).toBeLessThanOrEqual(50)
  expect(await total('from_x0')).toBe(2)
})

it('counts a room as it comes to life, each step once', async () => {
  const names = ['room_started', 'room_has_team', 'joined', 'agent_connected'] as const
  const before = await Promise.all(names.map(total))
  const sam = await start()
  await post('/api/join', { invite: sam.invite, me: { name: 'Riya' } })
  await post('/api/join', { invite: sam.invite, me: { name: 'Aman' } })
  await ping(sam.key)
  await ping(sam.key)
  await expect.poll(async () => (await Promise.all(names.map(total))).map((n, i) => n - before[i])).toEqual([1, 1, 2, 1])
})

it('shows an agent as connected as soon as it connects', async () => {
  const sam = await start()
  await ping(sam.key)
  const v = await (await post('/api/act', { type: 'view' }, key(sam.key))).json() as RoomView
  expect(v.room.members[0].agentSeenAt).toBeGreaterThan(0)
})

it('counts a room that is still used near its deadline once', async () => {
  const before = await total('used_near_deadline')
  const sam = await start()
  await post('/api/act', { type: 'addTask', title: 'early' }, key(sam.key))
  expect(await total('used_near_deadline')).toBe(before)
  await runInDurableObject(roomOf(sam.key), (_, s) => {
    const r = s.storage.kv.get<{ room: { startsAt: number; endsAt: number } }>('room')!
    r.room.startsAt = Date.now() - 20 * H
    r.room.endsAt = Date.now() + 2 * H
    s.storage.kv.put('room', r)
  })
  await post('/api/act', { type: 'addTask', title: 'late' }, key(sam.key))
  await post('/api/act', { type: 'addTask', title: 'later' }, key(sam.key))
  await expect.poll(() => total('used_near_deadline')).toBe(before + 1)
})

it('keeps feedback, and refuses empty or huge messages', async () => {
  expect((await post('/api/feedback', { text: '  The board is slow  ', replyTo: 'sam@example.com' }, { Origin: site })).status).toBe(200)
  expect(await env.NUMBERS.prepare('SELECT text, reply_to FROM feedback').first()).toEqual({ text: 'The board is slow', reply_to: 'sam@example.com' })
  expect((await post('/api/feedback', { text: '   ' }, { Origin: site })).status).toBe(400)
  expect((await post('/api/feedback', { text: 'a'.repeat(2001) }, { Origin: site })).status).toBe(400)
})
