import { runDurableObjectAlarm, runInDurableObject } from 'cloudflare:test'
import { env, exports } from 'cloudflare:workers'
import { describe, expect, it } from 'vitest'
import type { Plan, RoomView } from '../src/model'
import type { TeamRoom } from '../src/room'

const H = 3_600_000
const site = 'https://hextrove.com'
const call = (method: string, path: string, body?: unknown, key?: string, headers: Record<string, string> = {}) =>
  exports.default.fetch(new Request(`https://api.test${path}`, {
    method, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    headers: { ...(key && { Authorization: `Bearer ${key}` }), ...headers },
  }))
const act = async (key: string, a: object) => {
  const r = await call('POST', '/api/act', a, key)
  return { status: r.status, body: await r.json() as RoomView & { error?: string } }
}
const start = async () => {
  const r = await call('POST', '/api/rooms', { room: { name: 'Team Hex', endsAt: Date.now() + 20 * H }, me: { name: 'Sam', agent: 'Claude Code' } })
  expect(r.status).toBe(200)
  return r.json() as Promise<{ key: string; invite: string }>
}
const join = async (invite: string, name: string) => {
  const r = await call('POST', '/api/join', { invite, me: { name, agent: 'Cursor' } })
  return { status: r.status, body: await r.json() as { key: string; error?: string } }
}
const roomOf = (key: string) => env.ROOMS.getByName(key.split('_')[1]) as DurableObjectStub<TeamRoom>
const plan: Plan = {
  goal: 'Demo', inScope: [], outOfScope: [], agreement: [{ name: 'x', from: 'a', to: 'b', shape: 'GET /x' }],
  tasks: [{ title: 'A', detail: '', owner: 'Sam', dependsOn: [] }, { title: 'B', detail: '', owner: 'Riya', dependsOn: [] }],
}

describe('rooms', () => {
  it('starts, invites, and shares one board', async () => {
    const sam = await start()
    const riya = await join(sam.invite, 'Riya')
    await act(sam.key, { type: 'addTask', title: 'Login' })
    const { body } = await act(riya.body.key, { type: 'view' })
    expect(body.room.members.map((m) => m.name)).toEqual(['Sam', 'Riya'])
    expect(body.room.tasks[0].title).toBe('Login')
    expect(body.you).toBe(body.room.members[1].id)
    expect(body.aiPlanning).toBe(false)
  })
  it('never sends keys or their hashes', async () => {
    const sam = await start()
    const text = JSON.stringify((await act(sam.key, { type: 'view' })).body)
    const stored = await runInDurableObject(roomOf(sam.key), (_, s) => s.storage.kv.get<{ keys: Record<string, string> }>('room')!)
    expect(text).not.toContain(sam.key.split('_')[2])
    expect(text).not.toContain(Object.values(stored.keys)[0])
    expect(JSON.stringify(stored)).not.toContain(sam.key.split('_')[2])
  })
  it('turns away wrong keys, wrong invites and nonsense with a clear message', async () => {
    const sam = await start()
    const wrong = sam.key.slice(0, -4) + (sam.key.endsWith('aaaa') ? 'bbbb' : 'aaaa')
    expect((await act(wrong, { type: 'view' })).status).toBe(401)
    expect((await call('POST', '/api/act', { type: 'view' })).status).toBe(401)
    expect((await join(`${sam.invite.slice(0, 13)}${'a'.repeat(20)}`, 'X')).status).toBe(404)
    expect((await join('hello', 'X')).body.error).toContain('incomplete')
    expect((await call('POST', '/api/act', '{nope', sam.key)).status).toBe(400)
    expect((await act(sam.key, { type: 'launchRockets' })).status).toBe(400)
    expect((await call('POST', '/api/act', { type: 'remember', kind: 'note', text: 'x'.repeat(70_000) }, sam.key)).status).toBe(413)
    expect((await call('GET', '/nowhere')).status).toBe(404)
  })
  it('ends a removed person’s access, and the old invite after a reset', async () => {
    const sam = await start()
    const riya = await join(sam.invite, 'Riya')
    const id = (await act(riya.body.key, { type: 'view' })).body.you
    expect((await act(riya.body.key, { type: 'resetInvite' })).status).toBe(403)
    await act(sam.key, { type: 'removeMember', memberId: id })
    expect((await act(riya.body.key, { type: 'view' })).status).toBe(401)
    const fresh = (await act(sam.key, { type: 'resetInvite' })).body.invite
    expect((await join(sam.invite, 'Aman')).status).toBe(404)
    expect((await join(fresh, 'Aman')).status).toBe(200)
  })
  it('keeps every change when many arrive at once', async () => {
    const sam = await start()
    await Promise.all(Array.from({ length: 20 }, (_, i) => act(sam.key, { type: 'addTask', title: `t${i}` })))
    const { tasks } = (await act(sam.key, { type: 'view' })).body.room
    expect(new Set(tasks.map((t) => t.title)).size).toBe(20)
    expect(new Set(tasks.map((t) => t.id)).size).toBe(20)
  })
  it('lets only the lead delete the room, and then it is gone', async () => {
    const sam = await start()
    const riya = await join(sam.invite, 'Riya')
    expect((await call('DELETE', '/api/room', undefined, riya.body.key)).status).toBe(403)
    expect((await call('DELETE', '/api/room', undefined, sam.key)).status).toBe(200)
    expect((await act(sam.key, { type: 'view' })).status).toBe(401)
    expect((await join(sam.invite, 'Z')).status).toBe(404)
  })
  it('deletes itself 30 days after the deadline, not before', async () => {
    const sam = await start()
    const stub = roomOf(sam.key)
    await runDurableObjectAlarm(stub)
    expect((await act(sam.key, { type: 'view' })).status).toBe(200)
    await runInDurableObject(stub, (_, s) => {
      const r = s.storage.kv.get<{ room: { endsAt: number } }>('room')!
      r.room.endsAt = Date.now() - 31 * 24 * H
      s.storage.kv.put('room', r)
    })
    await runDurableObjectAlarm(stub)
    expect((await act(sam.key, { type: 'view' })).status).toBe(401)
  })
  it('answers our website and no other', async () => {
    const ours = await call('OPTIONS', '/api/act', undefined, undefined, { Origin: site })
    expect(ours.headers.get('Access-Control-Allow-Origin')).toBe(site)
    const theirs = await call('OPTIONS', '/api/act', undefined, undefined, { Origin: 'https://evil.example' })
    expect(theirs.headers.get('Access-Control-Allow-Origin')).toBeNull()
  })
  it('says so when AI planning is off', async () => {
    const sam = await start()
    const r = await call('POST', '/api/plan', {}, sam.key)
    expect([r.status, (await r.json() as { error: string }).error]).toEqual([503, expect.stringContaining('coding agent')])
  })
  it('counts AI plans per room and per day', async () => {
    const sam = await start()
    const stub = roomOf(sam.key)
    const secret = sam.key.split('_')[2]
    const results = []
    for (let i = 0; i < 6; i++) results.push((await stub.reserveAiPlan(secret)).ok)
    expect(results).toEqual([true, true, true, true, true, false])
    await stub.refundAiPlan(secret)
    expect((await stub.reserveAiPlan(secret)).ok).toBe(true)
    const meter = env.METER.getByName('test')
    expect([await meter.take(2), await meter.take(2), await meter.take(2)]).toEqual([true, true, false])
  })
})

describe('live updates', () => {
  const open = async (key: string) => {
    const r = await call('GET', '/api/live', undefined, undefined, { Upgrade: 'websocket', 'Sec-WebSocket-Protocol': `hextrove, ${key}` })
    if (!r.webSocket) return { status: r.status }
    const ws = r.webSocket
    const seen: RoomView[] = []
    let closed = 0
    let said = ''
    ws.addEventListener('message', (e: MessageEvent) => {
      const data = e.data as string
      if (data.startsWith('gone:')) said = data
      else seen.push(JSON.parse(data))
    })
    ws.addEventListener('close', (e: CloseEvent) => { closed = e.code })
    ws.accept()
    return { status: r.status, protocol: r.headers.get('Sec-WebSocket-Protocol'), seen, code: () => closed, said: () => said }
  }
  it('sends the room on opening and after every change, to each person as themselves', async () => {
    const sam = await start()
    const riya = await join(sam.invite, 'Riya')
    const live = await open(riya.body.key)
    expect([live.status, live.protocol]).toEqual([101, 'hextrove'])
    await act(sam.key, { type: 'addTask', title: 'Login' })
    await expect.poll(() => live.seen!.at(-1)?.room.tasks.length).toBe(1)
    expect(live.seen![0].room.tasks).toHaveLength(0)
    expect(live.seen!.at(-1)!.you).toBe(live.seen!.at(-1)!.room.members[1].id)
  })
  it('tells everyone watching when the room is deleted', async () => {
    const sam = await start()
    const riya = await join(sam.invite, 'Riya')
    const [one, two] = [await open(sam.key), await open(riya.body.key)]
    await expect.poll(() => two.seen!.length).toBe(1)
    expect((await call('DELETE', '/api/room', undefined, sam.key)).status).toBe(200)
    await expect.poll(() => [one.code!(), two.code!()]).toEqual([4004, 4004])
    expect([one.said!(), two.said!()]).toEqual(['gone:4004', 'gone:4004'])
  })
  it('closes on a removed person and refuses a wrong key', async () => {
    const sam = await start()
    const riya = await join(sam.invite, 'Riya')
    const live = await open(riya.body.key)
    await expect.poll(() => live.seen!.length).toBe(1)
    await act(sam.key, { type: 'removeMember', memberId: live.seen![0].you })
    await expect.poll(() => live.code!()).toBe(4001)
    expect(live.said!()).toBe('gone:4001')
    expect((await open(riya.body.key)).status).toBe(401)
    expect((await open('nonsense')).status).toBe(401)
  })
})

describe('coding agents', () => {
  const rpc = async (key: string | undefined, method: string, params: object = {}) => {
    const r = await call('POST', '/mcp', { jsonrpc: '2.0', id: 1, method, params }, key, {
      'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'MCP-Protocol-Version': '2025-06-18',
    })
    const raw = await r.text()
    const data = raw.startsWith('{') ? raw : /^data: (.+)$/m.exec(raw)?.[1]
    return { status: r.status, body: data ? JSON.parse(data) : null }
  }
  const tool = async (key: string, name: string, args: object = {}) => {
    const { body } = await rpc(key, 'tools/call', { name, arguments: args })
    return { text: body.result?.content?.[0]?.text as string, isError: !!body.result?.isError, raw: body }
  }

  it('connects, explains itself and lists its tools', async () => {
    const { key } = await start()
    const hello = await rpc(key, 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } })
    expect(hello.body.result.instructions).toContain('team_brief')
    const tools = (await rpc(key, 'tools/list')).body.result.tools.map((t: { name: string }) => t.name)
    expect(tools.sort()).toEqual(['add_task', 'ask_team', 'check_messages', 'hand_off', 'propose_plan', 'read_submission', 'remember', 'reply', 'search_memory', 'send_message', 'team_brief', 'update_task', 'write_submission'])
  })
  it('needs a working key', async () => {
    expect((await rpc(undefined, 'tools/list')).status).toBe(401)
    expect((await rpc(`hx_${'a'.repeat(12)}_${'a'.repeat(32)}`, 'tools/list')).status).toBe(401)
  })
  it('lets two agents report, hear about it, answer and settle', async () => {
    const sam = await start()
    const riya = (await join(sam.invite, 'Riya')).body
    await tool(riya.key, 'team_brief')
    const sent = await tool(sam.key, 'send_message', { kind: 'problem', to: 'Riya', text: 'GET /leaf returns 500, expected 200' })
    expect(sent.text).toContain('Sent as q')
    // whatever Riya’s agent does next, it hears about it
    expect((await tool(riya.key, 'search_memory', { query: 'x' })).text).toContain('New message from Sam’s agent')
    expect((await tool(riya.key, 'add_task', { title: 'Fix it' })).text).toContain('Call check_messages')
    const read = (await tool(riya.key, 'check_messages')).text
    expect(read).toContain('GET /leaf returns 500')
    expect((await tool(riya.key, 'check_messages')).text).toContain('Still waiting for an answer from you')
    expect((await tool(riya.key, 'reply', { messageId: /q\d+/.exec(read)![0], text: 'Fixed, pull main', settled: true })).text).toContain('settled')
    expect((await tool(sam.key, 'check_messages')).text).toContain('Riya’s agent, just now: Fixed, pull main')
    expect((await tool(sam.key, 'check_messages')).text).toBe('No new messages.')
    expect((await tool(sam.key, 'send_message', { kind: 'question', to: 'Zed', text: 'hi' })).isError).toBe(true)
  })
  it('drafts the submission for people to correct', async () => {
    const { key } = await start()
    expect((await tool(key, 'read_submission')).text).toContain('- pitch: empty')
    expect((await tool(key, 'write_submission', { pitch: 'Draft', how: 'Draft', check: ['Is it live?'] })).text).toContain('Nothing has been handed in')
    const { room } = (await act(key, { type: 'view' })).body
    expect(room.kit!.doubts[0].text).toBe('Is it live?')
    await act(key, { type: 'writeKit', parts: { pitch: 'Ours' }, was: room.kit!.parts.pitch!.at })
    expect((await tool(key, 'write_submission', { pitch: 'Again', check: [] })).text).toContain('a person wrote it: pitch')
    expect((await act(key, { type: 'view' })).body.room.kit!.parts.pitch!.text).toBe('Ours')
    // a cut-off sentence would be handed in, so too long is refused
    expect((await tool(key, 'write_submission', { pitch: 'x'.repeat(201), check: [] })).isError).toBe(true)
    expect((await act(key, { type: 'writeKit', parts: { nope: 'x' } })).status).toBe(400)
  })
  it('waits for an answer, and stops waiting when the person is removed', async () => {
    const sam = await start()
    const riya = (await join(sam.invite, 'Riya')).body
    const t0 = Date.now()
    const waiting = tool(sam.key, 'check_messages', { wait: 20 })
    await act(riya.key, { type: 'addTask', title: 'unrelated' })
    await act(riya.key, { type: 'say', kind: 'question', text: 'Which colour?' })
    expect((await waiting).text).toContain('Which colour?')
    expect(Date.now() - t0).toBeLessThan(10_000)
    const id = (await act(riya.key, { type: 'view' })).body.you
    // a first call that only reads still shows the agent as connected
    expect((await tool(riya.key, 'check_messages')).text).toContain('Which colour?')
    expect((await act(sam.key, { type: 'view' })).body.room.members[1].agentSeenAt).toBeTruthy()
    const shut = tool(riya.key, 'check_messages', { wait: 20 })
    // long enough to be waiting inside the room when the removal comes
    await new Promise((r) => setTimeout(r, 300))
    await act(sam.key, { type: 'removeMember', memberId: id })
    expect((await shut).isError).toBe(true)
    expect((await tool(sam.key, 'check_messages', { wait: 1 })).text).toBe('No new messages.')
  })
  it('opens a room saved before messages existed', async () => {
    const sam = await start()
    await runInDurableObject(roomOf(sam.key), (_, s) => {
      const old = s.storage.kv.get<{ room: { messages?: unknown; members: { readUpTo?: number }[] } }>('room')!
      delete old.room.messages
      for (const m of old.room.members) delete m.readUpTo
      s.storage.kv.put('room', old)
    })
    expect((await act(sam.key, { type: 'view' })).body.room.messages).toEqual([])
    expect((await tool(sam.key, 'check_messages')).text).toBe('No new messages.')
  })
  it('shares work between two people’s agents', async () => {
    const sam = await start()
    const riya = (await join(sam.invite, 'Riya')).body
    expect((await tool(sam.key, 'propose_plan', plan)).text).toContain('has to accept')
    const waiting = (await act(riya.key, { type: 'view' })).body
    expect(waiting.room.tasks).toHaveLength(0)
    await act(riya.key, { type: 'acceptPlan', at: waiting.room.proposal!.at })

    const brief = (await tool(riya.key, 'team_brief')).text
    const id = /Riya’s tasks\n- (t\d+) B/.exec(brief)![1]
    expect((await tool(riya.key, 'update_task', { taskId: id, status: 'working', progress: 30 })).text).toContain('working, 30%')
    await tool(riya.key, 'remember', { kind: 'dead_end', text: 'UPI real mode fails, use test mode' })
    expect((await tool(sam.key, 'search_memory', { query: 'upi failing' })).text).toContain('Dead end: UPI real mode fails')
    expect((await tool(sam.key, 'search_memory', { query: 'kubernetes' })).text).toBe('Nothing about that yet.')
    await tool(riya.key, 'hand_off', { done: 'form', next: 'connect', broken: 'css' })
    expect((await tool(sam.key, 'team_brief')).text).toContain('Done: form\n  Next: connect\n  Broken: css')

    const { room } = (await act(sam.key, { type: 'view' })).body
    expect(room.tasks.find((t) => t.id === id)).toMatchObject({ status: 'working', updatedBy: { via: 'agent' } })
    expect(room.members[1].agentSeenAt).toBeGreaterThan(0)
  })
  it('tells an agent who is on the team, so it can split the work', async () => {
    const sam = await start()
    await call('POST', '/api/join', { invite: sam.invite, me: { name: 'Neha', skills: 'Design' } })
    const brief = (await tool(sam.key, 'team_brief')).text
    expect(brief).toContain('## Team\n- Sam (your user), uses Claude Code\n- Neha, good at: Design, no coding agent')
  })
  it('never cuts an agent’s words short without telling it', async () => {
    const { key } = await start()
    const long = 'word '.repeat(300)
    for (const [name, args] of [
      ['remember', { kind: 'fix', text: long }],
      ['hand_off', { done: long, next: 'x' }],
      ['add_task', { title: 'x', detail: long }],
      ['propose_plan', { ...plan, tasks: [plan.tasks[0]], agreement: [{ name: 'x', from: 'a', to: 'b', shape: long }] }],
    ] as const) {
      const r = await tool(key, name, args)
      expect([name, r.isError || !!r.raw.error]).toEqual([name, true])
      expect(JSON.stringify(r.raw)).toMatch(/too.(big|long)|<=|at most|characters/i)
    }
    const { room } = (await act(key, { type: 'view' })).body
    expect([room.memory.length, room.tasks.length, room.proposal]).toEqual([0, 0, null])

    // a handoff that fills every part is kept whole
    await tool(key, 'hand_off', { done: 'd'.repeat(400), next: 'n'.repeat(280), broken: 'b'.repeat(280) })
    expect((await act(key, { type: 'view' })).body.room.memory[0].text).toBe(`Done: ${'d'.repeat(400)}\nNext: ${'n'.repeat(280)}\nBroken: ${'b'.repeat(280)}`)
  })
  it('explains mistakes instead of failing', async () => {
    const { key } = await start()
    const missing = await tool(key, 'update_task', { taskId: 't99', status: 'done' })
    expect([missing.isError, missing.text]).toEqual([true, 'There is no task t99 on the board.'])
    expect((await tool(key, 'propose_plan', { ...plan, tasks: [{ title: 'x', detail: '', owner: 'Bob', dependsOn: [] }] })).text).toContain('Bob')
  })
})
