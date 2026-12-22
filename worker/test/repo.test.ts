import { beforeEach, describe, expect, it } from 'vitest'
import {
  LIMITS, acceptPlan, addMember, addTask, briefing, createRoom, deleteTask, planWarnings, proposePlan, repoUrl, setRepo, setupTask, takeOver, updateTask, upgrade, waitingOn,
  type Actor, type Plan, type Room,
} from '../src/model'

const T0 = 1_800_000_000_000
const URL = 'https://github.com/owls/clinic'
let room: Room
let sam: Actor
let riya: Actor
let neha: Actor
const agentOf = (a: Actor): Actor => ({ ...a, via: 'agent' })
const t = (title: string, owner: string, dependsOn: number[] = []) => ({ title, detail: '', owner, dependsOn })
const plan: Plan = { goal: 'Show it', inScope: [], outOfScope: [], agreement: [], tasks: [t('Queue page', 'Sam'), t('Queue API', 'Riya'), t('Pitch', 'Neha'), t('Join it', 'Sam', [0, 1])] }
const go = () => { proposePlan(room, sam, plan, 'agent', T0); acceptPlan(room, sam, T0, T0) }
const waits = (title: string) => waitingOn(room, room.tasks.find((x) => x.title === title)!).map((x) => x.title)

beforeEach(() => {
  room = createRoom('r', { name: 'Owls', endsAt: T0 + 86_400_000 }, T0)
  ;[sam, riya, neha] = [['Sam', 'Codex'], ['Riya', 'Cursor'], ['Neha', '']].map(([name, agent]) => ({ memberId: addMember(room, { name, agent }, T0).id, via: 'web' as const }))
})

describe('the link', () => {
  it('reads every way people copy a GitHub address', () => {
    for (const s of [URL, `${URL}.git`, `${URL}/`, `${URL}/tree/main?x=1#a`, 'github.com/owls/clinic', 'http://www.github.com/owls/clinic', 'git@github.com:owls/clinic.git', 'ssh://git@github.com/owls/clinic.git', ` ${URL} `]) expect(repoUrl(s), s).toBe(URL)
    expect(repoUrl('https://github.com/a/b.c_d-e')).toBe('https://github.com/a/b.c_d-e')
  })
  it('refuses anything an agent shouldn’t clone or push to', () => {
    for (const s of ['https://evil.com/owls/clinic', 'https://github.com.evil.com/a/b', 'https://github.com/owls', 'https://github.com/owls/..', 'https://github.com/owls/.git', 'https://github.com/-x/y', 'https://github.com/a/b;rm -rf ~', 'https://github.com/a/$(id)', 'javascript:alert(1)//github.com/a/b', 'file:///etc/passwd']) expect(() => repoUrl(s), s).toThrow('isn’t a link')
    for (const s of ['https://ghp_abc@github.com/a/b', 'https://me:pw@github.com/a/b']) expect(() => repoUrl(s), s).toThrow('password or token')
  })
  it('comes from a person, and only the lead or whoever added it can change it', () => {
    expect(() => setRepo(room, agentOf(sam), URL, T0)).toThrow('A person has to')
    setRepo(room, riya, URL, T0)
    expect(() => setRepo(room, neha, 'github.com/x/y', T0)).toThrow('Only the person who')
    setRepo(room, sam, 'github.com/x/y', T0)
    setRepo(room, sam, '', T0)
    expect(room.repo).toBeNull()
  })
  it('is missing from rooms made before this, and they still open', () => {
    const { repo: _, ...old } = room
    expect(upgrade(old as Room).repo).toBeNull()
  })
})

describe('the starter project', () => {
  it('comes first for everyone who builds, whichever order the plan and link arrive in', () => {
    setRepo(room, riya, URL, T0); go()
    const first = room.tasks[0]
    expect([first.title, first.ownerId, first.branch]).toEqual(['Set up the shared project', riya.memberId, 'main'])
    expect([waits('Queue page'), waits('Pitch')]).toEqual([['Set up the shared project'], []])
    updateTask(room, agentOf(riya), first.id, { status: 'done' }, T0)
    expect(waits('Queue page')).toEqual([])

    room.repo = null; room.tasks = []
    go(); expect(room.tasks).toHaveLength(4)
    setRepo(room, sam, URL, T0)
    expect([room.tasks[0].title, room.tasks[0].ownerId, room.tasks.length]).toEqual(['Set up the shared project', sam.memberId, 5])
  })
  it('is there once after planning again, and stays away once deleted', () => {
    setRepo(room, sam, URL, T0); go(); go()
    expect(room.tasks.filter((x) => x.title.startsWith('Set up'))).toHaveLength(1)
    expect(waits('Queue API')).toEqual(['Set up the shared project'])
    updateTask(room, sam, room.tasks[0].id, { status: 'done' }, T0); go()
    expect(room.tasks.filter((x) => x.title.startsWith('Set up'))).toHaveLength(1)
    deleteTask(room, sam, room.tasks[0].id); go()
    expect(room.tasks).toHaveLength(4)
  })
  it('isn’t added for someone building alone, or past the limit', () => {
    room.members[1].agent = ''
    setRepo(room, sam, URL, T0); go()
    expect(room.tasks).toHaveLength(4)
    room.members[1].agent = 'Cursor'
    while (room.tasks.length < LIMITS.tasks) addTask(room, sam, { title: 'x' }, T0)
    setRepo(room, sam, 'github.com/x/y', T0)
    expect([setupTask(room), room.tasks.length]).toEqual([undefined, LIMITS.tasks])
  })
  it('tells agents already at work about the link, once', () => {
    go(); updateTask(room, agentOf(sam), room.tasks[0].id, { status: 'working' }, T0)
    setRepo(room, sam, URL, T0)
    expect(room.messages.map((m) => [m.to, m.text.includes(URL)])).toEqual([[null, true]])
    expect(waits('Queue page')).toEqual([])
  })
})

describe('branches', () => {
  it('are named when someone who builds starts, and passed on when the task is', () => {
    go(); setRepo(room, sam, URL, T0)
    const at = (title: string) => room.tasks.find((x) => x.title === title)!
    updateTask(room, agentOf(riya), at('Queue API').id, { status: 'working' }, T0)
    updateTask(room, neha, at('Pitch').id, { status: 'working' }, T0)
    const { id, branch } = at('Queue API')
    expect([branch, at('Pitch').branch]).toEqual([`${id}-queue-api`, undefined])
    updateTask(room, riya, id, { title: 'Renamed' }, T0)
    expect(at('Renamed').branch).toBe(branch)
    takeOver(room, sam, id, T0)
    expect([room.memory.at(-1)!.text, room.messages.at(-1)!.text].every((x) => x.includes(branch!))).toBe(true)
  })
  it('work for titles in any script, and refuse names that could harm a command', () => {
    setRepo(room, sam, URL, T0)
    const x = addTask(room, sam, { title: 'कतार पेज', ownerId: sam.memberId }, T0)
    expect(updateTask(room, sam, x.id, { status: 'working' }, T0).branch).toBe(x.id)
    for (const b of ['-D main', '--force', 'a b', 'a;ls', '$(id)', 'a..b', 'a/', 'x.lock', '`id`', '../x']) expect(() => updateTask(room, sam, x.id, { branch: b }, T0), b).toThrow('isn’t a branch name')
    expect(updateTask(room, sam, x.id, { branch: 'feature/queue-2' }, T0).branch).toBe('feature/queue-2')
  })
})

describe('what agents and people are told', () => {
  it('gives the link and who goes first', () => {
    expect(briefing(room, sam.memberId, T0)).toContain('There is no shared repository yet')
    go(); setRepo(room, sam, URL, T0)
    expect(briefing(room, sam.memberId, T0)).toMatch(/The team shares one repository: https:\/\/github.com\/owls\/clinic[^]*comes first, and it’s Sam’s/)
    expect(briefing(room, riya.memberId, T0)).toContain('Sam has')
    updateTask(room, sam, room.tasks[0].id, { status: 'done' }, T0)
    expect(briefing(room, riya.memberId, T0)).not.toContain('starter project')
  })
  it('warns when no task joins the parts', () => {
    const w = 'No task puts everyone’s parts together and runs the whole thing.'
    expect(planWarnings(plan, room.members)).not.toContain(w)
    expect(planWarnings({ ...plan, tasks: plan.tasks.slice(0, 3) }, room.members)).toContain(w)
  })
})
