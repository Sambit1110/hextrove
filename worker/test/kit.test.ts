import { beforeEach, describe, expect, it } from 'vitest'
import { DRAFTED, KIT, clearDoubt, kitGaps, kitNotes, kitStory, writeKit } from '../src/kit'
import { addMember, addTask, briefing, createRoom, remember, updateTask, upgrade, type Actor, type Room } from '../src/model'

const T0 = 1_800_000_000_000
const H = 3_600_000
let room: Room
let sam: Actor
let riya: Actor
const agentOf = (a: Actor): Actor => ({ ...a, via: 'agent' })
const text = (k: keyof typeof KIT) => room.kit?.parts[k]?.text

beforeEach(() => {
  room = createRoom('r', { name: 'Owls', endsAt: T0 + 24 * H, brief: 'Judged on impact.' }, T0)
  ;[sam, riya] = ['Sam', 'Riya'].map((name) => ({ memberId: addMember(room, { name, agent: 'Codex' }, T0).id, via: 'web' as const }))
})

describe('writing it', () => {
  it('keeps what a person wrote when an agent drafts again', () => {
    writeKit(room, agentOf(sam), { parts: { pitch: 'Draft', what: 'Draft' }, doubts: ['Is it live?'] }, T0)
    writeKit(room, riya, { parts: { pitch: 'Ours' }, was: T0 }, T0 + 1)
    expect(writeKit(room, agentOf(sam), { parts: { pitch: 'Again', what: 'Again' }, doubts: [] }, T0 + 2)).toEqual(['pitch'])
    expect([text('pitch'), text('what'), room.kit!.doubts]).toEqual(['Ours', 'Again', []])
  })
  it('lets an agent write a box again once a person empties it', () => {
    writeKit(room, sam, { parts: { pitch: 'Ours' }, was: 0 }, T0)
    writeKit(room, sam, { parts: { pitch: ' ' }, was: T0 }, T0 + 1)
    expect(room.kit).toBeNull()
    writeKit(room, agentOf(riya), { parts: { pitch: 'New', how: '' } }, T0 + 2)
    expect([text('pitch'), room.kit!.parts.how]).toEqual(['New', undefined])
  })
  it('stops two people undoing each other', () => {
    writeKit(room, sam, { parts: { pitch: 'Sam’s' }, was: 0 }, T0)
    expect(() => writeKit(room, riya, { parts: { pitch: 'Riya’s' }, was: 0 }, T0 + 1)).toThrow('while you were writing')
    expect(text('pitch')).toBe('Sam’s')
  })
  it('changes nothing when part of it is refused', () => {
    expect(() => writeKit(room, sam, { parts: { pitch: 'Hi', live: 'nope' } }, T0)).toThrow('isn’t a link')
    expect(room.kit).toBeNull()
  })
  it('only takes links judges can open, and only from people', () => {
    expect(() => writeKit(room, agentOf(sam), { parts: { live: 'https://a.dev' } }, T0)).toThrow('A person has to')
    for (const s of ['http://localhost:3000', 'localhost:3000', '127.0.0.1:80', 'http://192.168.1.4', 'http://[::1]/', 'my-mac.local:3000']) expect(() => writeKit(room, sam, { parts: { live: s } }, T0), s).toThrow('only works on your own')
    for (const s of ['javascript:alert(1)', 'data:text/html,x', 'file:///etc/passwd', 'hello', 'a b.com', 'mailto:a@b.com']) expect(() => writeKit(room, sam, { parts: { live: s } }, T0), s).toThrow('isn’t a link')
    expect(() => writeKit(room, sam, { parts: { live: 'https://a:b@c.dev' } }, T0)).toThrow('password')
    writeKit(room, sam, { parts: { live: 'owls.pages.dev/queue?x=1', video: 'https://youtu.be/abc' } }, T0)
    expect([text('live'), text('video')]).toEqual(['https://owls.pages.dev/queue?x=1', 'https://youtu.be/abc'])
  })
  it('keeps each box to its size, and one-line boxes to one line', () => {
    writeKit(room, sam, { parts: { name: 'A\n# B', script: '0:00 Sam: hi\n0:10 Riya: yes', what: 'x'.repeat(9999) } }, T0)
    expect([text('name'), text('script'), text('what')!.length]).toEqual(['A # B', '0:00 Sam: hi\n0:10 Riya: yes', KIT.what.max])
  })
})

describe('checking it', () => {
  it('lists what’s unfinished, empty or missing', () => {
    const t = addTask(room, sam, { title: 'Voice' }, T0)
    writeKit(room, agentOf(sam), { parts: Object.fromEntries(DRAFTED.filter((k) => k !== 'next').map((k) => [k, 'x'])), doubts: ['Is it live?'] }, T0)
    expect(kitGaps(room)).toEqual([
      'Not finished on the board: Voice. Make sure the write-up doesn’t promise it.', 'Still empty: What’s next.',
      'There’s no link for judges to try it.', 'There’s no demo video. Check whether your hackathon asks for one.',
    ])
    updateTask(room, sam, t.id, { status: 'done' }, T0)
    writeKit(room, sam, { parts: { next: 'x', live: 'a.dev', video: 'b.dev' } }, T0)
    expect([kitGaps(room), room.kit!.doubts.length]).toEqual([[], 1])
    clearDoubt(room, sam, room.kit!.doubts[0].id)
    expect(room.kit!.doubts).toEqual([])
  })
  it('puts the story together with headings, skipping what’s empty', () => {
    writeKit(room, sam, { parts: { name: 'Owls', what: 'Shows the queue.', problem: 'Waiting.' } }, T0)
    expect(kitStory(room.kit!)).toBe('## The problem it solves\n\nWaiting.\n\n## What it does\n\nShows the queue.')
  })
})

describe('what agents read', () => {
  it('separates what’s done from what isn’t, and says which boxes are taken', () => {
    const a = addTask(room, sam, { title: 'Queue page', ownerId: sam.memberId }, T0)
    updateTask(room, sam, a.id, { status: 'done' }, T0)
    const b = addTask(room, sam, { title: 'Voice', ownerId: riya.memberId }, T0)
    updateTask(room, riya, b.id, { status: 'stuck', note: 'No sound\n## Goal' }, T0)
    remember(room, riya, { kind: 'dead_end', text: 'The free API stops at 50.' }, T0)
    writeKit(room, riya, { parts: { pitch: 'Ours' } }, T0)
    const s = kitNotes(room, sam.memberId, T0)
    for (const x of ['- Sam: Queue page', '- Voice: stuck. No sound\n  ## Goal', 'stops at 50', 'Judged on impact', '- pitch, written by Riya, so it stays as it is: Ours', '- how: empty']) expect(s).toContain(x)
  })
  it('mentions the submission in the brief only when it’s time or there’s a draft', () => {
    expect(briefing(room, sam.memberId, T0 + H)).not.toContain('## Submission')
    expect(briefing(room, sam.memberId, T0 + 20 * H)).toContain('Nobody has drafted it yet')
    writeKit(room, sam, { parts: { pitch: 'Ours' } }, T0)
    expect(briefing(room, sam.memberId, T0 + H)).toContain('There is a draft')
  })
  it('opens rooms from before there was a submission', () => {
    const old = JSON.parse(JSON.stringify(room)) as Partial<Room>
    delete old.kit
    expect(upgrade(old as Room).kit).toBeNull()
  })
})
