import { DurableObject } from 'cloudflare:workers'
import { clearDoubt, kitNotes, writeKit } from './kit'
import { hash, makeInvite, makeKey, newInvite, newSecret } from './keys'
import {
  DAY, LIMITS, RoomError, acceptPlan, addFeature, addMember, addOption, addTask, askTeam, briefing, clearRound, createRoom, deleteTask, dismissPlan, editRoom, finishRound, forget, inbox, markRead, member,
  memoryLine, nudge, proposePlan, remember, removeFeature, removeMember, reply, say, searchMemory, setAgreement, setRepo, settle, takeOver, unread, updateTask, upgrade, view, vote, voteFeature,
  type Action, type Actor, type NewMember, type NewRoom, type Plan, type Proposal, type Room, type RoomView,
} from './model'
import { count, type Count } from './numbers'

/** Errors lose their class on the way out of a Durable Object, so results say whether they worked. */
export type Result<T> = { ok: true; value: T } | { ok: false; error: string; status: number }

interface Stored {
  room: Room
  invite: string
  /** Member id to the hash of their key. */
  keys: Record<string, string>
  /** Set once the room has been counted as used near its deadline. */
  finishing?: true
}

export interface Joined { key: string; invite: string }

const KEEP_FOR = 30 * DAY
const NEAR_DEADLINE = DAY / 8
/** Shorter than the minute after which some agents give up on a tool. */
const LONGEST_WAIT = 45_000
export const CLOSE_REMOVED = 4001
export const CLOSE_DELETED = 4004
export const CLOSE_TOO_MANY = 4008
export const CLOSE_NEW_KEY = 4009
/** Tabs and devices one person can have open. */
const CONNECTIONS = 10

/** Browsers report a close up to two seconds late, so say why in a message first. */
function end(ws: WebSocket, code: number) {
  ws.send(`gone:${code}`)
  ws.close(code)
}

/** One team's room. Every change goes through here one at a time, then out to everyone watching. */
export class TeamRoom extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    // browsers check the line is alive without waking the room
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  /* -------------------------------------------------- called by the Worker */

  async create(roomId: string, input: NewRoom, me: NewMember): Promise<Result<Joined>> {
    return this.attempt(async () => {
      const secret = newSecret()
      const hashed = await hash(secret)
      if (this.read()) throw new RoomError('Please try again.', 409)
      const now = Date.now()
      const room = createRoom(roomId, input, now)
      const m = addMember(room, me, now)
      const invite = newInvite()
      this.save({ room, invite, keys: { [m.id]: hashed } })
      this.count('room_started')
      return { key: makeKey(roomId, secret), invite: makeInvite(roomId, invite) }
    })
  }

  async join(invite: string, me: NewMember): Promise<Result<Joined>> {
    return this.attempt(async () => {
      const secret = newSecret()
      const hashed = await hash(secret)
      const s = this.read()
      if (!s || s.invite !== invite) throw new RoomError('This invite link doesn’t work any more. Ask your team for a new one.', 404)
      const m = addMember(s.room, me, Date.now())
      s.keys[m.id] = hashed
      this.save(s)
      this.count('joined')
      if (s.room.members.length === 2) this.count('room_has_team')
      return { key: makeKey(s.room.id, secret), invite: makeInvite(s.room.id, s.invite) }
    })
  }

  async act(secret: string, via: Actor['via'], a: Action): Promise<Result<RoomView>> {
    let drafted = false
    const r = await this.change(secret, via, (s, by, now) => {
      const { room } = s
      switch (a.type) {
        case 'view': return false
        case 'editRoom': editRoom(room, by, a, now); break
        case 'addTask': addTask(room, by, a, now); break
        case 'updateTask': updateTask(room, by, a.taskId, a, now); break
        case 'deleteTask': deleteTask(room, by, a.taskId); break
        case 'remember': remember(room, by, a, now); break
        case 'forget': forget(room, by, a.memoryId); break
        case 'say': say(room, by, a, now); break
        case 'reply': reply(room, by, a.messageId, a, now); break
        case 'settle': settle(room, by, a.messageId, a.settled); break
        case 'setAgreement': setAgreement(room, by, a.items); break
        case 'proposePlan': proposePlan(room, by, a.plan, 'agent', now); break
        case 'acceptPlan': acceptPlan(room, by, a.at, now); break
        case 'dismissPlan': dismissPlan(room, by); break
        case 'takeOver': takeOver(room, by, a.taskId, now); break
        case 'setRepo': setRepo(room, by, a.url, now); break
        case 'writeKit': {
          const had = !!room.kit
          writeKit(room, by, a, now)
          drafted = !had && !!room.kit
          break
        }
        case 'clearDoubt': clearDoubt(room, by, a.doubtId); break
        case 'askTeam': askTeam(room, by, a.questions, now); break
        case 'vote': vote(room, by, a.questionId, a.options); break
        case 'addOption': addOption(room, by, a.questionId, a.label); break
        case 'addFeature': addFeature(room, by, a.text, now); break
        case 'voteFeature': voteFeature(room, by, a.featureId, a.on); break
        case 'removeFeature': removeFeature(room, by, a.featureId); break
        case 'finishRound': finishRound(room, by, a.picks, now); break
        case 'clearRound': clearRound(room, by); break
        case 'removeMember':
          removeMember(room, by, a.memberId, now)
          delete s.keys[a.memberId]
          // they still know the invite, so it has to change or they could walk back in
          if (a.memberId !== by.memberId) s.invite = newInvite()
          break
        case 'resetInvite':
          if (!member(room, by.memberId).lead) throw new RoomError('Only the person who started the room can do that.', 403)
          s.invite = newInvite()
          break
      }
    })
    const counted = ({ acceptPlan: 'plan_accepted', finishRound: 'questions_finished', takeOver: 'task_taken_over' } as const)[a.type as string]
    if (r.ok && counted) this.count(counted)
    if (r.ok && a.type === 'setRepo' && a.url.trim()) this.count('repo_added')
    if (r.ok && drafted) this.count('submission_drafted')
    return r
  }

  /** Counts an AI plan before it runs, so five clicks at once can't buy ten plans. */
  async reserveAiPlan(secret: string): Promise<Result<RoomView>> {
    return this.change(secret, 'web', ({ room }) => {
      if (room.aiPlansUsed >= LIMITS.aiPlans) throw new RoomError(`This room has used its ${LIMITS.aiPlans} AI plans. Ask a connected coding agent to suggest one instead.`, 429)
      room.aiPlansUsed++
    })
  }

  async refundAiPlan(secret: string): Promise<Result<RoomView>> {
    return this.change(secret, 'web', ({ room }) => { room.aiPlansUsed = Math.max(0, room.aiPlansUsed - 1) })
  }

  async propose(secret: string, plan: Plan, source: Proposal['source']): Promise<Result<RoomView>> {
    return this.change(secret, 'web', ({ room }, by, now) => { proposePlan(room, by, plan, source, now) })
  }

  async brief(secret: string): Promise<Result<string>> {
    return this.attempt(async () => {
      const { s, by } = await this.enter(secret, 'agent')
      const text = briefing(s.room, by.memberId, Date.now())
      markRead(s.room, by.memberId)
      this.save(s)
      return text
    })
  }

  async search(secret: string, query: string): Promise<Result<string>> {
    return this.attempt(async () => {
      const { s, by } = await this.enter(secret, 'agent')
      const now = Date.now()
      const found = searchMemory(s.room, query).map((m) => memoryLine(s.room, m, now)).join('\n')
      return (found || 'Nothing about that yet.') + nudge(s.room, by.memberId)
    })
  }

  async notes(secret: string): Promise<Result<string>> {
    return this.attempt(async () => {
      const { s, by } = await this.enter(secret, 'agent')
      return kitNotes(s.room, by.memberId, Date.now()) + nudge(s.room, by.memberId)
    })
  }

  /** What's new for this agent. With `wait`, holds on for up to that many milliseconds until something is. */
  async messages(secret: string, wait: number): Promise<Result<string>> {
    return this.attempt(async () => {
      const until = Date.now() + Math.min(Math.max(0, wait), LONGEST_WAIT)
      for (;;) {
        // look the key up again each time: the person may have been removed while we waited
        const { s, by } = await this.enter(secret, 'agent')
        const left = until - Date.now()
        if (!unread(s.room, by.memberId).length && left > 0) { await this.nextChange(left); continue }
        const text = inbox(s.room, by.memberId, Date.now())
        markRead(s.room, by.memberId)
        this.save(s)
        return text
      }
    })
  }

  /**
   * Swaps this person's key for a new one, for when the old one got out. Nothing else about them changes.
   * Their browser makes the new key and saves it before asking, so a lost answer can't lock them out.
   */
  async renewKey(secret: string, fresh: string): Promise<Result<true>> {
    return this.attempt(async () => {
      const hashed = await hash(fresh)
      const { s, by } = await this.enter(secret, 'web')
      s.keys[by.memberId] = hashed
      for (const ws of this.ctx.getWebSockets(by.memberId)) {
        try { end(ws, CLOSE_NEW_KEY) } catch { /* already closed */ }
      }
      this.save(s)
      return true as const
    })
  }

  async destroy(secret: string): Promise<Result<true>> {
    return this.attempt(async () => {
      const { s, by } = await this.enter(secret, 'web')
      if (!member(s.room, by.memberId).lead) throw new RoomError('Only the person who started the room can delete it.', 403)
      await this.erase()
      return true as const
    })
  }

  /* -------------------------------------------------- live updates */

  /** Opens the live connection. The Worker passes the key in a header it read from the handshake. */
  async fetch(request: Request): Promise<Response> {
    const r = await this.attempt(() => this.enter(request.headers.get('x-room-secret') ?? '', 'web'))
    if (!r.ok) return Response.json({ error: r.error }, { status: r.status })
    const { s, by } = r.value
    const since = (ws: WebSocket) => Number(ws.deserializeAttachment()) || 0
    const open = this.ctx.getWebSockets(by.memberId).filter((ws) => ws.readyState === WebSocket.OPEN).sort((a, b) => since(b) - since(a))
    // the oldest are the ones to go
    for (const ws of open.slice(CONNECTIONS - 1)) {
      try { end(ws, CLOSE_TOO_MANY) } catch { /* already closed */ }
    }
    const pair = new WebSocketPair()
    this.ctx.acceptWebSocket(pair[1], [by.memberId])
    pair[1].serializeAttachment(Date.now())
    pair[1].send(JSON.stringify(this.show(s, by.memberId)))
    return new Response(null, { status: 101, webSocket: pair[0], headers: { 'Sec-WebSocket-Protocol': 'hextrove' } })
  }

  // the room only speaks; changes arrive through act(). Our page never sends anything else
  async webSocketMessage(ws: WebSocket) { ws.close(1008) }
  async webSocketClose(ws: WebSocket, code: number) {
    // 1005 and 1006 mean "no code" and may not be sent back
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code) } catch { /* already closed */ }
  }

  async alarm() {
    const s = this.read()
    if (!s) return
    const due = s.room.endsAt + KEEP_FOR
    if (Date.now() < due) await this.ctx.storage.setAlarm(due)
    else await this.erase()
  }

  /* -------------------------------------------------- inside */

  private waiting = new Set<() => void>()

  private nextChange(ms: number) {
    return new Promise<void>((done) => {
      const wake = () => { clearTimeout(timer); this.waiting.delete(wake); done() }
      const timer = setTimeout(wake, ms)
      this.waiting.add(wake)
    })
  }

  private read(): Stored | undefined {
    const s = this.ctx.storage.kv.get<Stored>('room')
    if (s) upgrade(s.room)
    return s
  }

  private save(s: Stored) {
    s.room.version++
    this.ctx.storage.kv.put('room', s)
    void this.ctx.storage.setAlarm(s.room.endsAt + KEEP_FOR)
    for (const ws of this.ctx.getWebSockets()) {
      const [memberId] = this.ctx.getTags(ws)
      try {
        if (s.keys[memberId]) ws.send(JSON.stringify(this.show(s, memberId)))
        else end(ws, CLOSE_REMOVED)
      } catch { /* it closed while we were sending */ }
    }
    for (const wake of [...this.waiting]) wake()
  }

  private show(s: Stored, memberId: string): RoomView {
    return view(s.room, memberId, makeInvite(s.room.id, s.invite), !!this.env.ANTHROPIC_API_KEY)
  }

  private async enter(secret: string, via: Actor['via']): Promise<{ s: Stored; by: Actor; firstContact: boolean }> {
    const hashed = await hash(secret)
    // read after the wait, so what follows works on the latest room
    const s = this.read()
    const memberId = s && Object.keys(s.keys).find((id) => s.keys[id] === hashed)
    if (!s || !memberId) throw new RoomError('This key doesn’t open a room. You may have been removed, or the room was deleted.', 401)
    const m = member(s.room, memberId)
    const firstContact = via === 'agent' && !m.agentSeenAt
    if (via === 'agent') m.agentSeenAt = Date.now()
    return { s, by: { memberId, via }, firstContact }
  }

  /** Runs one change. If it throws, nothing is saved. Return false when nothing changed. */
  private change(secret: string, via: Actor['via'], fn: (s: Stored, by: Actor, now: number) => void | false) {
    return this.attempt(async () => {
      const { s, by, firstContact } = await this.enter(secret, via)
      const now = Date.now()
      const changed = fn(s, by, now) !== false
      const { startsAt, endsAt } = s.room
      const finishing = changed && !s.finishing && now < endsAt && now > Math.max(endsAt - NEAR_DEADLINE, (startsAt + endsAt) / 2)
      if (finishing) s.finishing = true
      // an agent that has only just connected is news to the people watching
      if (changed || firstContact) this.save(s)
      if (firstContact) this.count('agent_connected')
      if (finishing) this.count('used_near_deadline')
      return this.show(s, by.memberId)
    })
  }

  private count(what: Count) {
    this.ctx.waitUntil(count(this.env, what))
  }

  private async attempt<T>(fn: () => Promise<T>): Promise<Result<T>> {
    try {
      return { ok: true, value: await fn() }
    } catch (e) {
      if (e instanceof RoomError) return { ok: false, error: e.message, status: e.status }
      throw e
    }
  }

  private async erase() {
    for (const ws of this.ctx.getWebSockets()) {
      try { end(ws, CLOSE_DELETED) } catch { /* already closed */ }
    }
    await this.ctx.storage.deleteAlarm()
    await this.ctx.storage.deleteAll()
    for (const wake of [...this.waiting]) wake()
  }
}

/** Counts AI plans across every room, so a busy day can't run up an unlimited bill. */
export class Meter extends DurableObject<Env> {
  async take(max: number): Promise<boolean> {
    const day = new Date().toISOString().slice(0, 10)
    const used = this.ctx.storage.kv.get<{ day: string; n: number }>('plans')
    const n = used?.day === day ? used.n : 0
    if (n >= max) return false
    this.ctx.storage.kv.put('plans', { day, n: n + 1 })
    return true
  }
}
