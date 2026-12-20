import { describe, expect, it } from 'vitest'
import { addMember, createRoom } from '../src/model'
import { draftPlan, planRequest } from '../src/planner'

const T0 = 1_800_000_000_000
const room = createRoom('r', { name: 'Hex', brief: 'Help farmers', endsAt: T0 + 24 * 3_600_000 }, T0)
addMember(room, { name: 'Sam', skills: 'React', agent: 'Claude Code' }, T0)
addMember(room, { name: 'Neha', skills: 'Design' }, T0)

const plan = { goal: 'g', inScope: ['a'], outOfScope: [], tasks: [{ title: 't', detail: 'd', owner: 'Sam', dependsOn: [] }], agreement: [] }
const reply = (text: string, stop_reason = 'end_turn') => Response.json({
  id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', stop_reason, stop_sequence: null,
  content: text ? [{ type: 'text', text }] : [], usage: { input_tokens: 1, output_tokens: 1 },
})

describe('AI planner', () => {
  it('asks for a structured plan and returns it', async () => {
    let sent: Record<string, any> = {}
    const got = await draftPlan('k', room, T0, async (_url, init) => { sent = JSON.parse(String(init!.body)); return reply(JSON.stringify(plan)) })
    expect(got).toEqual(plan)
    expect(sent).toMatchObject({ model: 'claude-opus-5-5', fallbacks: 'default', output_config: { effort: 'medium', format: { type: 'json_schema' } } })
    expect(sent.thinking).toBeUndefined()
  })
  it('tells Claude who is on the team, how long is left and who doesn’t code', () => {
    const text = planRequest(room, T0)
    expect(text).toContain('Time left: 1d 0h')
    expect(text).toContain('Neha. Good at: Design. Doesn’t use a coding agent.')
    expect(text).toContain('<brief>\nHelp farmers\n</brief>')
  })
  it('separates failures that cost nothing from ones that did', async () => {
    const error = () => Response.json({ type: 'error', error: { type: 'authentication_error', message: 'no' } }, { status: 401 })
    await expect(draftPlan('k', room, T0, async () => error())).rejects.toMatchObject({ spent: false })
    await expect(draftPlan('k', room, T0, async () => reply('', 'refusal'))).rejects.toMatchObject({ spent: true })
    await expect(draftPlan('k', room, T0, async () => reply('{"goal": "cut o', 'max_tokens'))).rejects.toMatchObject({ spent: true })
  })
})
