import { beforeEach, describe, expect, it } from 'vitest'
import {
  addFeature, addMember, addOption, addTask, askTeam, briefing, clearRound, createRoom, finishRound, hasAnswered, lastMessage, leading, quietFor, removeMember, reply, say,
  takeOver, tied, unseen, updateTask, upgrade, vote, voteFeature, type Actor, type NewQuestion, type Room, votesNeeded } from '../src/model'

const T0 = 1_800_000_000_000
const MIN = 60_000
let room: Room
let sam: Actor
let riya: Actor
let aman: Actor
let neha: Actor
const agentOf = (a: Actor): Actor => ({ ...a, via: 'agent' })
const qs = (n = 3): NewQuestion[] => Array.from({ length: n }, (_, i) => ({ text: `Question ${i}?`, why: 'It matters', options: [{ label: 'Web page', note: '4 hours' }, { label: 'Phone app', note: '12 hours' }, { label: 'Bot', note: '3 hours' }] }))

beforeEach(() => {
  room = createRoom('r', { name: 'Owls', brief: 'Fix repairs', endsAt: T0 + 24 * 60 * MIN }, T0)
  ;[sam, riya, aman, neha] = ['Sam', 'Riya', 'Aman', 'Neha'].map((name) => ({ memberId: addMember(room, { name, agent: 'Codex' }, T0).id, via: 'web' as const }))
})

describe('deciding what to build', () => {
  it('lets an agent ask, and only people answer', () => {
    const { questions: [q] } = askTeam(room, agentOf(sam), qs(), T0)
    vote(room, riya, q.id, [1])
    expect(q.votes).toEqual({ [riya.memberId]: [1] })
    expect(() => vote(room, agentOf(riya), q.id, [0])).toThrow('Only people')
    expect(() => finishRound(room, agentOf(sam), [], T0)).toThrow('Only people')
  })
  it('refuses weak or broken questions, and leaves the room as it was', () => {
    const next = room.nextId
    expect(() => askTeam(room, sam, qs(2), T0)).toThrow('at least 3')
    expect(() => askTeam(room, sam, [...qs(2), { text: 'x?', options: [{ label: 'only' }] }], T0)).toThrow('Question 3 needs at least 2')
    expect(() => askTeam(room, sam, [...qs(2), { text: 'x?', options: [{ label: 'Web' }, { label: 'web ' }] }], T0)).toThrow('same option twice')
    expect([room.round, room.nextId]).toEqual([null, next])
  })
  it('doesn’t let new questions wipe answers people already gave', () => {
    const r = askTeam(room, agentOf(sam), qs(), T0)
    askTeam(room, agentOf(riya), qs(4), T0) // nobody has answered, so this is fine
    expect(room.round!.questions).toHaveLength(4)
    expect(r).not.toBe(room.round)
    vote(room, sam, room.round!.questions[0].id, [0])
    expect(() => askTeam(room, agentOf(sam), qs(), T0)).toThrow('already answering')
    expect(() => clearRound(room, riya)).toThrow('Only the person who started')
    clearRound(room, sam)
    expect(room.round).toBeNull()
  })
  it('takes one answer or several, a change of mind, and an answer of your own', () => {
    const [one, , many] = askTeam(room, sam, qs().map((q, i) => ({ ...q, many: i === 2 })), T0).questions
    expect(() => vote(room, sam, one.id, [0, 1])).toThrow('Pick one')
    expect(() => vote(room, sam, one.id, [9])).toThrow('isn’t in the list')
    vote(room, sam, one.id, [0]); vote(room, sam, one.id, [2])
    expect(one.votes[sam.memberId]).toEqual([2])
    vote(room, sam, one.id, [])
    expect(one.votes).toEqual({})
    addOption(room, riya, one.id, 'WhatsApp bot')
    expect([one.options[3].label, one.votes[riya.memberId]]).toEqual(['WhatsApp bot', [3]])
    addOption(room, aman, one.id, ' whatsapp  BOT')
    expect([one.options.length, one.votes[aman.memberId]]).toEqual([4, [3]])
    vote(room, sam, many.id, [2, 0]); addOption(room, sam, many.id, 'Kiosk')
    expect(many.votes[sam.memberId]).toEqual([0, 2, 3])
  })
  it('finds the winner, and asks the lead about a tie', () => {
    const [a, b, c] = askTeam(room, sam, qs(), T0).questions
    for (const p of [sam, riya, aman]) vote(room, p, a.id, [1])
    vote(room, neha, a.id, [0])
    vote(room, sam, b.id, [0]); vote(room, riya, b.id, [2])
    expect([leading(a), tied(a), leading(b), tied(b), leading(c), tied(c)]).toEqual([[1], false, [0, 2], true, [], false])
    expect(() => finishRound(room, riya, [], T0)).toThrow('Only the person who started')
    expect(() => finishRound(room, sam, [], T0)).toThrow('is a tie')
    expect(() => finishRound(room, sam, [{ questionId: b.id, option: 1 }], T0)).toThrow('is a tie')
    expect(room.memory).toHaveLength(0)
    finishRound(room, sam, [{ questionId: b.id, option: 2 }], T0)
    // the question nobody answered is left out
    expect(room.memory.map((m) => [m.kind, m.text])).toEqual([['decision', 'Question 0? Phone app (12 hours)'], ['decision', 'Question 1? Bot (3 hours)']])
    expect(() => vote(room, sam, a.id, [0])).toThrow('finished')
  })
  it('sorts features by whether half the team wants them', () => {
    const [q] = askTeam(room, sam, qs(), T0).questions
    vote(room, sam, q.id, [0])
    addFeature(room, riya, 'Works offline', T0)
    addFeature(room, aman, 'Dark mode', T0)
    expect(() => addFeature(room, sam, 'dark  mode', T0)).toThrow('already added')
    const [offline, dark] = room.round!.features
    voteFeature(room, sam, offline.id, true); voteFeature(room, sam, offline.id, true)
    expect(offline.votes).toHaveLength(2)
    voteFeature(room, sam, dark.id, true); voteFeature(room, sam, dark.id, false)
    finishRound(room, sam, [], T0)
    expect(room.memory.slice(1).map((m) => m.text)).toEqual(['Features the team voted in: Works offline', 'Only if there is time left: Dark mode'])
  })
  it('needs a second person before a feature goes in the plan', () => {
    const team = (n: number) => ({ members: room.members.slice(0, n) })
    expect([1, 2, 3, 4].map((n) => votesNeeded(team(n)))).toEqual([1, 2, 2, 2])
    expect(votesNeeded({ members: Array(7).fill(room.members[0]) })).toBe(4)
  })
  it('tells agents to wait, then gives them the decisions', () => {
    const r = askTeam(room, sam, qs(), T0)
    for (const q of r.questions) vote(room, riya, q.id, [0])
    expect([hasAnswered(r, riya.memberId), hasAnswered(r, sam.memberId)]).toEqual([true, false])
    expect(briefing(room, sam.memberId, T0)).toContain('1 of 4 have answered all 3 questions. Don’t suggest a plan')
    finishRound(room, sam, [], T0)
    const after = briefing(room, sam.memberId, T0)
    expect(after).not.toContain('Don’t suggest a plan')
    expect(after).toContain('Decision: Question 0? Web page')
  })
  it('drops a removed person’s votes, and opens rooms from before this existed', () => {
    const [q] = askTeam(room, sam, qs(), T0).questions
    vote(room, riya, q.id, [0]); addFeature(room, riya, 'Maps', T0)
    removeMember(room, sam, riya.memberId, T0)
    expect([q.votes, room.round!.features[0].votes]).toEqual([{}, []])
    const old = structuredClone(room) as Partial<Room>
    delete old.round
    expect(upgrade(old as Room).round).toBeNull()
  })
})

describe('taking over', () => {
  it('notices when a working agent goes quiet, and nothing else', () => {
    const t = addTask(room, sam, { title: 'Login', ownerId: sam.memberId }, T0)
    updateTask(room, agentOf(sam), t.id, { status: 'working' }, T0)
    expect(quietFor(room, t, T0 + 60 * MIN)).toBe(0) // no agent was ever connected
    room.members[0].agentSeenAt = T0 + 5 * MIN
    expect(quietFor(room, t, T0 + 24 * MIN)).toBe(0)
    expect(quietFor(room, t, T0 + 25 * MIN)).toBe(20 * MIN)
    updateTask(room, sam, t.id, { status: 'done' }, T0)
    expect(quietFor(room, t, T0 + 90 * MIN)).toBe(0)
  })
  it('moves the task with its progress, keeps a handoff, and tells the person who had it', () => {
    const t = addTask(room, sam, { title: 'Login', ownerId: sam.memberId }, T0)
    updateTask(room, agentOf(sam), t.id, { status: 'working', progress: 40, note: 'Form works, API next. Branch login' }, T0)
    takeOver(room, riya, t.id, T0)
    expect([t.ownerId, t.status, t.progress, t.note]).toEqual([riya.memberId, 'working', 40, 'Form works, API next. Branch login'])
    expect(room.memory[0]).toMatchObject({ kind: 'handoff', taskId: t.id, text: 'Riya took over “Login” from Sam at 40% done. Last note: Form works, API next. Branch login' })
    expect(room.messages[0]).toMatchObject({ to: sam.memberId, taskId: t.id })
    expect(briefing(room, sam.memberId, T0)).toContain('don’t carry on with it')
    expect(() => takeOver(room, riya, t.id, T0)).toThrow('already yours')
    // back and forth doesn't fail on the message that's still open
    takeOver(room, sam, t.id, T0); takeOver(room, riya, t.id, T0)
    expect(t.ownerId).toBe(riya.memberId)
    updateTask(room, riya, t.id, { status: 'done' }, T0)
    expect(() => takeOver(room, sam, t.id, T0)).toThrow('already done')
  })
})

describe('messages people haven’t seen', () => {
  it('counts what’s for them, and answers in their own threads', () => {
    say(room, riya, { kind: 'question', text: 'to Sam', to: sam.memberId }, T0)
    say(room, riya, { kind: 'question', text: 'to all' }, T0)
    say(room, riya, { kind: 'question', text: 'to Aman', to: aman.memberId }, T0)
    expect(unseen(room, sam.memberId, 0).map((m) => m.text)).toEqual(['to Sam', 'to all'])
    expect(unseen(room, riya.memberId, 0)).toEqual([])
    const upTo = lastMessage(room)
    expect(unseen(room, sam.memberId, upTo)).toEqual([])
    reply(room, aman, room.messages[2].id, { text: 'yes' }, T0)
    expect([unseen(room, sam.memberId, upTo).length, unseen(room, riya.memberId, upTo).length]).toEqual([0, 1])
  })
})
