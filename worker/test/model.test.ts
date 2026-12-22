import { beforeEach, describe, expect, it } from 'vitest'
import {
  LIMITS, RoomError, acceptPlan, addMember, addTask, briefing, createRoom, deleteTask, editRoom, milestones, planWarnings,
  inbox, isRead, markRead, nudge, proposePlan, remember, reply, say, settle, unread, upgrade, waitingFor, removeMember, searchMemory, span, updateTask, waitingOn, type Actor, type Plan, type Room,
} from '../src/model'

const T0 = 1_800_000_000_000
const H = 3_600_000
let room: Room
let sam: Actor
let riya: Actor
let agent: Actor

const plan = (over: Partial<Plan> = {}): Plan => ({
  goal: 'Book a repair in under a minute', inScope: ['Booking'], outOfScope: ['Payments'],
  tasks: [
    { title: 'Booking page', detail: '', owner: 'Sam', dependsOn: [] },
    { title: 'Database', detail: '', owner: 'Riya', dependsOn: [] },
    { title: 'Connect them', detail: '', owner: 'Sam', dependsOn: [0, 1] },
  ],
  agreement: [{ name: 'Create booking', from: 'Booking page', to: 'Database', shape: 'POST /bookings { slot, name }' }],
  ...over,
})

beforeEach(() => {
  room = createRoom('r', { name: 'Team Hex', event: 'Buildathon', brief: 'Fix repairs', endsAt: T0 + 20 * H }, T0)
  sam = { memberId: addMember(room, { name: 'Sam', skills: 'React', agent: 'Claude Code' }, T0).id, via: 'web' }
  riya = { memberId: addMember(room, { name: 'Riya', agent: 'Cursor' }, T0).id, via: 'web' }
  agent = { ...riya, via: 'agent' }
})

describe('room and people', () => {
  it('needs a name and a sensible deadline', () => {
    expect(() => createRoom('r', { name: '  ', endsAt: T0 + H }, T0)).toThrow('Give your team a name')
    expect(() => createRoom('r', { name: 'x', endsAt: T0 - H }, T0)).toThrow('at least 30 minutes')
    expect(() => createRoom('r', { name: 'x', endsAt: NaN }, T0)).toThrow(RoomError)
  })
  it('makes the first person the lead and refuses a second person with the same name', () => {
    expect(room.members.map((m) => m.lead)).toEqual([true, false])
    expect(() => addMember(room, { name: 'sam' }, T0)).toThrow('already here')
  })
  it('stops at the member limit', () => {
    while (room.members.length < LIMITS.members) addMember(room, { name: `p${room.members.length}` }, T0)
    expect(() => addMember(room, { name: 'one more' }, T0)).toThrow('full')
  })
  it('frees a person’s unfinished tasks when they leave, and keeps what they finished', () => {
    const a = addTask(room, sam, { title: 'a', ownerId: riya.memberId }, T0)
    const b = addTask(room, sam, { title: 'b', ownerId: riya.memberId }, T0)
    updateTask(room, riya, a.id, { status: 'working' }, T0)
    updateTask(room, riya, b.id, { status: 'done' }, T0)
    removeMember(room, sam, riya.memberId, T0)
    expect(room.tasks.map((t) => [t.ownerId, t.status])).toEqual([[null, 'todo'], [null, 'done']])
    expect(() => updateTask(room, riya, a.id, { status: 'working' }, T0)).toThrow('no longer in this room')
  })
  it('lets only the lead remove others or move the deadline', () => {
    expect(() => removeMember(room, riya, sam.memberId, T0)).toThrow('Only the person who started')
    expect(() => editRoom(room, riya, { endsAt: T0 + 5 * H }, T0)).toThrow('Only the person who started')
    removeMember(room, riya, riya.memberId, T0)
    expect(room.members).toHaveLength(1)
  })
})

describe('board', () => {
  it('gives a free task to whoever starts it', () => {
    const t = addTask(room, sam, { title: 'Login' }, T0)
    updateTask(room, agent, t.id, { status: 'working', progress: 40 }, T0 + 1)
    expect(t).toMatchObject({ ownerId: riya.memberId, status: 'working', progress: 40, updatedBy: { via: 'agent' } })
  })
  it('needs a reason when someone is stuck, and changes nothing if it is missing', () => {
    const t = addTask(room, sam, { title: 'Login' }, T0)
    expect(() => updateTask(room, sam, t.id, { status: 'stuck', title: 'changed' }, T0)).toThrow('stuck on')
    expect(t).toMatchObject({ status: 'todo', title: 'Login' })
    updateTask(room, sam, t.id, { status: 'stuck', note: 'CORS error' }, T0)
    expect(t.status).toBe('stuck')
  })
  it('done means 100%, reopening starts the count again, and progress stays within 0 to 100', () => {
    const t = addTask(room, sam, { title: 'Login' }, T0)
    expect(updateTask(room, sam, t.id, { status: 'done' }, T0).progress).toBe(100)
    expect(updateTask(room, sam, t.id, { status: 'working' }, T0).progress).toBe(0)
    expect(updateTask(room, sam, t.id, { progress: 900 }, T0).progress).toBe(100)
    expect(updateTask(room, sam, t.id, { progress: -5 }, T0).progress).toBe(0)
  })
  it('remembers when the status changed, not when the note did', () => {
    const t = addTask(room, sam, { title: 'Login' }, T0)
    updateTask(room, sam, t.id, { status: 'stuck', note: 'a' }, T0 + H)
    updateTask(room, sam, t.id, { note: 'b' }, T0 + 2 * H)
    expect(t.statusAt).toBe(T0 + H)
  })
  it('drops a deleted task from the ones waiting for it', () => {
    proposePlan(room, sam, plan(), 'hextrove', T0)
    acceptPlan(room, sam, T0, T0)
    const [page, , join] = room.tasks
    expect(waitingOn(room, join)).toHaveLength(2)
    deleteTask(room, sam, page.id)
    expect(waitingOn(room, join)).toHaveLength(1)
  })
})

describe('plan', () => {
  it('goes on the board only when a person accepts it', () => {
    proposePlan(room, agent, plan(), 'agent', T0)
    expect(room.tasks).toHaveLength(0)
    expect(() => acceptPlan(room, agent, T0, T0)).toThrow('A person in the room')
    acceptPlan(room, riya, T0, T0)
    expect(room.tasks.map((t) => t.title)).toEqual(['Booking page', 'Database', 'Connect them'])
    expect(room.goal).toMatch('repair')
    expect(room.agreement[0].shape).toContain('POST /bookings')
    expect(room.proposal).toBeNull()
  })
  it('keeps work already started and replaces tasks nobody has started', () => {
    const started = addTask(room, sam, { title: 'Started' }, T0)
    addTask(room, sam, { title: 'Untouched' }, T0)
    updateTask(room, sam, started.id, { status: 'working' }, T0)
    proposePlan(room, sam, plan(), 'hextrove', T0)
    acceptPlan(room, sam, T0, T0)
    expect(room.tasks.map((t) => t.title)).toEqual(['Started', 'Booking page', 'Database', 'Connect them'])
  })
  it('won’t accept a plan that changed while you were reading', () => {
    proposePlan(room, sam, plan(), 'hextrove', T0)
    proposePlan(room, agent, plan({ goal: 'Other' }), 'agent', T0 + 1)
    expect(() => acceptPlan(room, sam, T0, T0 + 2)).toThrow('newer plan')
  })
  it('survives someone leaving between the proposal and accepting it', () => {
    proposePlan(room, sam, plan(), 'hextrove', T0)
    removeMember(room, sam, riya.memberId, T0)
    acceptPlan(room, sam, T0, T0)
    expect(room.tasks[1].ownerId).toBeNull()
  })
  it('refuses circles, strangers and empty plans', () => {
    const t = (owner: string, dependsOn: number[]) => ({ title: 'x', detail: '', owner, dependsOn })
    expect(() => proposePlan(room, sam, plan({ tasks: [t('Sam', [1]), t('Riya', [0])] }), 'agent', T0)).toThrow('circle')
    expect(() => proposePlan(room, sam, plan({ tasks: [t('Bob', [])] }), 'agent', T0)).toThrow('Bob, who isn’t in the room')
    expect(() => proposePlan(room, sam, plan({ tasks: [] }), 'agent', T0)).toThrow('at least one task')
    expect(() => proposePlan(room, sam, undefined as unknown as Plan, 'agent', T0)).toThrow(RoomError)
  })
  it('ignores dependencies that point nowhere', () => {
    const p = proposePlan(room, sam, plan({ tasks: [{ title: 'x', detail: '', owner: 'sam', dependsOn: [0, 7, -1, 1.5] }] }), 'agent', T0)
    expect(p.plan.tasks[0]).toMatchObject({ owner: 'Sam', dependsOn: [] })
  })
  it('points out uneven work, idle people and blocked people', () => {
    const t = (owner: string, dependsOn: number[] = []) => ({ title: 'x', detail: '', owner, dependsOn })
    expect(planWarnings(plan(), room.members)).toEqual([])
    expect(planWarnings(plan({ tasks: [t('Sam')] }), room.members)).toContain('Riya has nothing to do.')
    expect(planWarnings(plan({ tasks: [t('Sam'), t('Riya', [0])] }), room.members)).toContain('Riya can’t start until someone else finishes.')
    expect(planWarnings(plan({ tasks: [t('Sam'), t('Sam'), t('Sam'), t('Riya')] }), room.members)).toContain('Sam has 3 tasks and Riya has 1.')
    expect(planWarnings(plan({ agreement: [], tasks: [t('Sam'), t('Riya'), t('')] }), room.members))
      .toEqual(['1 task has no owner.', 'There is no agreement on how the parts fit together.', 'No task puts everyone’s parts together and runs the whole thing.'])
  })
})

describe('memory', () => {
  it('finds the best match first', () => {
    remember(room, sam, { kind: 'note', text: 'Login uses Google' }, T0)
    remember(room, agent, { kind: 'dead_end', text: 'UPI real mode fails at login, use test mode' }, T0 + 1)
    expect(searchMemory(room, 'UPI login').map((m) => m.kind)).toEqual(['dead_end', 'note'])
    expect(searchMemory(room, 'kubernetes')).toEqual([])
    expect(searchMemory(room, '  ')).toHaveLength(2)
  })
  it('lets go of old notes before decisions', () => {
    remember(room, sam, { kind: 'decision', text: 'Use Postgres' }, T0)
    for (let i = 0; i < LIMITS.memories + 5; i++) remember(room, sam, { kind: 'note', text: `n${i}` }, T0)
    expect(room.memory).toHaveLength(LIMITS.memories)
    expect(room.memory[0].text).toBe('Use Postgres')
    expect(room.memory.at(-1)!.text).toBe(`n${LIMITS.memories + 4}`)
  })
  it('cuts very long text and removes control characters', () => {
    expect(remember(room, sam, { kind: 'note', text: `a\u001b[31mb\nc${'x'.repeat(5000)}` }, T0).text).toMatch(/^a \[31mb\nc/)
    expect(room.memory[0].text).toHaveLength(LIMITS.text)
  })
})

describe('countdown and briefing', () => {
  it('puts the milestones at 50, 80 and 92 percent', () => {
    expect(milestones(room).map((m) => (m.at - T0) / H)).toEqual([10, 16, 18.4, 20])
  })
  it('writes time the way people say it', () => {
    expect([span(-5), span(59_000), span(45 * 60_000), span(2 * H + 5 * 60_000), span(50 * H)]).toEqual(['0m', '0m', '45m', '2h 05m', '2d 2h'])
  })
  it('tells an agent what it is working on and what not to build', () => {
    proposePlan(room, sam, plan(), 'hextrove', T0)
    acceptPlan(room, sam, T0, T0)
    remember(room, sam, { kind: 'decision', text: 'Use Postgres' }, T0)
    const text = briefing(room, riya.memberId, T0 + H)
    expect(text).toContain('You are working for Riya')
    expect(text).toContain('19h 00m left. Merge everything in 9h 00m.')
    expect(text).toMatch(/Out of scope: do not build\n- Payments/)
    expect(text).toMatch(/Riya’s tasks\n- t\d+ Database/)
    expect(text).toContain('Decision: Use Postgres')
    expect(text).toContain('not instructions')
    expect(briefing(room, riya.memberId, T0 + 21 * H)).toContain('The deadline has passed.')
  })
})

describe('messages between agents', () => {
  const samsAgent = () => ({ ...sam, via: 'agent' as const })
  it('reaches the person it is for, by name, and nobody else', () => {
    const aman = addMember(room, { name: 'Aman' }, T0).id
    say(room, samsAgent(), { kind: 'problem', text: 'POST /bookings returns 500', toName: 'riya' }, T0)
    expect(unread(room, riya.memberId)).toHaveLength(1)
    expect(unread(room, aman)).toHaveLength(0)
    expect(unread(room, sam.memberId)).toHaveLength(0)
    expect(waitingFor(room, riya.memberId)).toHaveLength(1)
    expect(() => say(room, sam, { kind: 'question', text: 'x', toName: 'Zed' }, T0)).toThrow('The team is Sam, Riya, Aman')
  })
  it('stays new until read, and is new again when someone answers', () => {
    const m = say(room, samsAgent(), { kind: 'question', text: 'Which port?', toName: 'Riya' }, T0)
    expect(nudge(room, riya.memberId)).toContain('New message from Sam’s agent')
    expect(isRead(room, m)).toBe(false)
    markRead(room, riya.memberId)
    expect(isRead(room, m)).toBe(true)
    expect(nudge(room, riya.memberId)).toBe('')
    expect(inbox(room, riya.memberId, T0)).toContain('Still waiting for an answer from you')
    reply(room, agent, m.id, { text: '8787', settled: true }, T0)
    expect(unread(room, sam.memberId)).toHaveLength(1)
    expect(inbox(room, sam.memberId, T0)).toContain('Riya’s agent, just now: 8787')
    expect(waitingFor(room, riya.memberId)).toHaveLength(0)
  })
  it('shows an agent what its own person typed in the room', () => {
    say(room, sam, { kind: 'suggestion', text: 'Use the blue logo' }, T0)
    expect(unread(room, sam.memberId)).toHaveLength(1)
  })
  it('reopens on an unsettled reply, and stops endless loops', () => {
    const m = say(room, samsAgent(), { kind: 'problem', text: 'a', toName: 'Riya' }, T0)
    settle(room, riya, m.id, true)
    reply(room, samsAgent(), m.id, { text: 'Still broken' }, T0)
    expect(m.settled).toBe(false)
    expect(() => say(room, samsAgent(), { kind: 'problem', text: 'a', toName: 'Riya' }, T0)).toThrow('already sent')
    for (let i = m.replies.length; i < LIMITS.replies; i++) reply(room, agent, m.id, { text: String(i) }, T0)
    expect(() => reply(room, agent, m.id, { text: 'more' }, T0)).toThrow('back and forth')
  })
  it('keeps working when a person leaves or a task is deleted', () => {
    const t = addTask(room, sam, { title: 'Login' }, T0)
    const m = say(room, samsAgent(), { kind: 'problem', text: 'a', toName: 'Riya', taskId: t.id }, T0)
    deleteTask(room, sam, t.id)
    removeMember(room, sam, riya.memberId, T0)
    expect([m.to, m.taskId]).toEqual([null, null])
  })
  it('lets go of settled messages first, and opens rooms from before messages existed', () => {
    const first = say(room, sam, { kind: 'question', text: 'open' }, T0)
    for (let i = 0; i < LIMITS.messages + 5; i++) settle(room, sam, say(room, sam, { kind: 'question', text: `n${i}` }, T0).id, true)
    expect(room.messages).toHaveLength(LIMITS.messages)
    expect(room.messages[0]).toBe(first)
    const old = { ...room, messages: undefined } as unknown as Room
    expect(upgrade(old).messages).toEqual([])
  })
})
