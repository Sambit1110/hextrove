import type * as z from 'zod/v4'
import { actionSchema, createSchema, joinSchema, keySchema } from './actions'
import { hash, newRoomId, readInvite, readKey } from './keys'
import { mcp } from './mcp'
import type { Room, RoomView } from './model'
import { count, feedbackSchema, saveFeedback, visitSchema } from './numbers'
import { PlannerError, draftPlan } from './planner'
import type { Result } from './room'

export { Meter, TeamRoom } from './room'

const MAX_BODY = 64 * 1024
const BUSY = 'That’s a lot of requests at once. Wait a minute and try again.'
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const fail = (error: string, status: number) => json({ error }, status)
const send = <T>(r: Result<T>) => (r.ok ? json(r.value) : fail(r.error, r.status))

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const cors = corsFor(request, env)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    let res: Response
    try {
      res = await route(request, env, ctx)
    } catch (e) {
      console.error(e instanceof Error ? e.stack : e)
      res = fail('Something went wrong on our side. Please try again.', 500)
    }
    if (res.status === 101) return res
    const out = new Response(res.body, res)
    for (const [k, v] of Object.entries(cors)) out.headers.set(k, v)
    out.headers.set('X-Content-Type-Options', 'nosniff')
    return out
  },
} satisfies ExportedHandler<Env>

async function route(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const { pathname } = new URL(request.url)
  const at = `${request.method} ${pathname}`

  if (at === 'GET /') return new Response('Hextrove team rooms. Start one at https://hextrove.com/team/\n')

  if (pathname === '/mcp') {
    const key = bearer(request)
    if (!key) return fail('Connect with the command from your team room, so it includes your key.', 401)
    if (!await steady(request, env, key.secret)) return fail(BUSY, 429)
    const raw = request.body ? await read(request) : undefined
    if (raw === null) return fail('That’s too long.', 413)
    // every tool checks the key itself. Anything else is checked here, so a removed person's agent can't even list the tools
    if (!isToolCall(raw)) {
      const known = await room(env, key.roomId).act(key.secret, 'agent', { type: 'view' })
      if (!known.ok) return fail(known.error, known.status)
    }
    return mcp(room(env, key.roomId), key.secret).fetch(new Request(request, { body: raw }))
  }

  if (at === 'POST /api/rooms') {
    if (!await allowed(request, env.ENTRY_LIMIT)) return fail('Too many rooms from this network right now. Wait a minute and try again.', 429)
    const b = await body(request, createSchema)
    if (b instanceof Response) return b
    const id = newRoomId()
    return send(await room(env, id).create(id, b.room, b.me))
  }

  if (at === 'POST /api/join') {
    if (!await allowed(request, env.JOIN_LIMIT)) return fail('Too many people joining from this network right now. Wait a minute and try again.', 429)
    const b = await body(request, joinSchema)
    if (b instanceof Response) return b
    const invite = readInvite(b.invite)
    if (!invite) return fail('This invite link looks incomplete. Copy it again from your team.', 400)
    return send(await room(env, invite.roomId).join(invite.secret, b.me))
  }

  if (at === 'POST /api/visit') {
    // only from our own pages, so other sites can't add to the totals
    if (!fromSite(request, env) || !await allowed(request, env.VISIT_LIMIT)) return new Response(null, { status: 204 })
    const b = await body(request, visitSchema)
    if (b instanceof Response) return b
    await count(env, `visit_${b.page}`)
    if (b.from) await count(env, `from_${b.from}`)
    return new Response(null, { status: 204 })
  }

  if (at === 'POST /api/feedback') {
    if (!await allowed(request, env.FEEDBACK_LIMIT)) return fail('That’s a lot of messages at once. Wait a minute and try again.', 429)
    const b = await body(request, feedbackSchema)
    if (b instanceof Response) return b
    return await saveFeedback(env, b) ? json({ sent: true }) : fail('We’ve had too many messages today. Please try again tomorrow.', 429)
  }

  if (at === 'GET /api/live') {
    if (request.headers.get('Upgrade') !== 'websocket') return fail('This address is for live updates.', 426)
    // browsers can't set headers on a WebSocket, so the key arrives as the second subprotocol
    const key = readKey(request.headers.get('Sec-WebSocket-Protocol')?.split(',')[1])
    if (!key) return fail('This needs a room key.', 401)
    if (!await steady(request, env, key.secret)) return fail(BUSY, 429)
    return room(env, key.roomId).fetch('https://room/live', { headers: { Upgrade: 'websocket', 'x-room-secret': key.secret } })
  }

  const key = bearer(request)
  if (!key) return pathname.startsWith('/api/') ? fail('Open the room with your own link first.', 401) : fail('Not found.', 404)
  if (!await steady(request, env, key.secret)) return fail(BUSY, 429)
  const stub = room(env, key.roomId)

  if (at === 'POST /api/act') {
    const b = await body(request, actionSchema)
    if (b instanceof Response) return b
    return send(await stub.act(key.secret, 'web', b) as Result<RoomView>)
  }

  if (at === 'POST /api/plan') {
    const work = aiPlan(env, stub, key.secret)
    // finish and save the plan even if the person closes the tab
    ctx.waitUntil(work.catch(() => {}))
    return work
  }

  if (at === 'POST /api/key') {
    const b = await body(request, keySchema)
    if (b instanceof Response) return b
    const fresh = readKey(b.key)
    if (fresh?.roomId !== key.roomId) return fail('That isn’t a key for this room.', 400)
    const r = await stub.renewKey(key.secret, fresh.secret)
    return r.ok ? json({ changed: true }) : fail(r.error, r.status)
  }

  if (at === 'DELETE /api/room') {
    const r = await stub.destroy(key.secret)
    return r.ok ? json({ deleted: true }) : fail(r.error, r.status)
  }

  return fail('Not found.', 404)
}

async function aiPlan(env: Env, stub: ReturnType<typeof room>, secret: string): Promise<Response> {
  if (!env.ANTHROPIC_API_KEY) return fail('AI planning isn’t switched on here. Ask a connected coding agent to suggest a plan.', 503)
  const reserved = await stub.reserveAiPlan(secret) as Result<RoomView>
  if (!reserved.ok) return fail(reserved.error, reserved.status)
  if (!await env.METER.getByName('plans').take(Number(env.AI_PLANS_PER_DAY) || 0)) {
    await stub.refundAiPlan(secret)
    return fail('The AI planner has reached today’s limit. Ask a connected coding agent to suggest a plan.', 429)
  }
  try {
    const plan = await draftPlan(env.ANTHROPIC_API_KEY, reserved.value.room as Room, Date.now())
    return send(await stub.propose(secret, plan, 'hextrove') as Result<RoomView>)
  } catch (e) {
    if (!(e instanceof PlannerError)) throw e
    if (!e.spent) await stub.refundAiPlan(secret)
    return fail(e.message, e.status)
  }
}

/* ------------------------------------------------------------------ plumbing */

const room = (env: Env, id: string) => env.ROOMS.getByName(id)

const bearer = (request: Request) => readKey(/^Bearer\s+(\S+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1])

/** Generous, because a whole hackathon can share one Wi-Fi address. */
/** True for a single tool call, which is most of what agents send. */
function isToolCall(raw?: string) {
  try { return JSON.parse(raw ?? '')?.method === 'tools/call' } catch { return false }
}

async function allowed(request: Request, limit: RateLimit) {
  const { success } = await limit.limit({ key: network(request.headers.get('CF-Connecting-IP') ?? 'local') })
  return success
}

/** One home or phone gets a whole /64 of IPv6 addresses, so that part counts as one network. */
function network(ip: string): string {
  if (!ip.includes(':')) return ip
  const [head, tail] = ip.split('::')
  const start = head.split(':').filter(Boolean)
  const end = tail?.split(':').filter(Boolean) ?? []
  const all = tail === undefined ? start : [...start, ...Array<string>(Math.max(0, 8 - start.length - end.length)).fill('0'), ...end]
  return all.slice(0, 4).map((x) => parseInt(x, 16).toString(16)).join(':')
}

/** Checked before a room is woken: first the network, so made-up keys run out too, then the key itself. */
async function steady(request: Request, env: Env, secret: string) {
  if (!await allowed(request, env.NETWORK_LIMIT)) return false
  return (await env.KEY_LIMIT.limit({ key: await hash(secret) })).success
}

/** The body as text, or null once it's clearly too long. Stops reading there, so a huge one can't use up the memory. */
async function read(request: Request): Promise<string | null> {
  const decoder = new TextDecoder()
  let left = MAX_BODY * 3 // bytes: a character in Hindi or Bengali takes three
  let out = ''
  for await (const chunk of request.body ?? []) {
    left -= chunk.byteLength
    if (left < 0) return null
    out += decoder.decode(chunk, { stream: true })
  }
  out += decoder.decode()
  return out.length > MAX_BODY ? null : out
}

async function body<S extends z.ZodType>(request: Request, schema: S): Promise<z.infer<S> | Response> {
  const raw = await read(request)
  if (raw === null) return fail('That’s too long.', 413)
  let data: unknown
  try { data = JSON.parse(raw) } catch { return fail('That request couldn’t be read.', 400) }
  const r = schema.safeParse(data)
  return r.success ? r.data : fail('Some details are missing or in the wrong form.', 400)
}

const fromSite = (request: Request, env: Env) => env.SITE_ORIGINS.split(',').includes(request.headers.get('Origin') ?? '')

function corsFor(request: Request, env: Env): Record<string, string> {
  if (!fromSite(request, env)) return { Vary: 'Origin' }
  return {
    'Access-Control-Allow-Origin': request.headers.get('Origin')!,
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}
