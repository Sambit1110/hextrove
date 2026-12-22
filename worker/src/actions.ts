import * as z from 'zod/v4'
import { LIMITS, MEMORY_KINDS, MESSAGE_KINDS, STATUSES, type Action } from './model'

/**
 * What the outside world can send. This checks shapes only; lengths and rules are in model.ts,
 * which trims text instead of refusing it.
 */
const planOf = (line: z.ZodString, text: z.ZodString) => z.object({
  goal: text.describe('One sentence: what the team will show at the demo.'),
  inScope: z.array(line).describe('What gets built. Short phrases.'),
  outOfScope: z.array(line).describe('Tempting things the team agrees not to build.'),
  tasks: z.array(z.object({
    title: line.describe('What is done when this is finished, in a few words.'),
    detail: text.describe('What it includes and how to tell it works.'),
    owner: z.string().describe('Exactly one team member’s name, as written in the team list.'),
    dependsOn: z.array(z.number().int()).describe('Positions in this list, counting from 0, that must be finished first. Usually empty.'),
  })),
  agreement: z.array(z.object({
    name: line.describe('What passes between two parts, such as “Create booking”.'),
    from: line.describe('The part that sends it.'),
    to: line.describe('The part that receives it.'),
    shape: text.describe('The exact form: address, fields, types, an example.'),
  })).describe('How the parts fit together, so people can build at the same time.'),
})

/** For the website and our own planner. */
export const planSchema = planOf(z.string(), z.string())
/** For agents: too long is refused with a reason, so they can shorten it themselves. */
export const line = z.string().max(LIMITS.title)
export const text = z.string().max(LIMITS.text)
export const agentPlanSchema = planOf(line, text)

const memberId = z.string().max(20)
const taskId = z.string().max(20)

export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('view') }),
  z.object({ type: z.literal('editRoom'), event: z.string().optional(), brief: z.string().optional(), goal: z.string().optional(), endsAt: z.number().optional() }),
  z.object({ type: z.literal('addTask'), title: z.string(), detail: z.string().optional(), ownerId: memberId.nullish() }),
  z.object({
    type: z.literal('updateTask'), taskId, title: z.string().optional(), detail: z.string().optional(), ownerId: memberId.nullish(),
    status: z.enum(STATUSES).optional(), progress: z.number().optional(), note: z.string().optional(),
  }),
  z.object({ type: z.literal('deleteTask'), taskId }),
  z.object({ type: z.literal('remember'), kind: z.enum(MEMORY_KINDS), text: z.string(), taskId: taskId.nullish() }),
  z.object({ type: z.literal('forget'), memoryId: z.string().max(20) }),
  z.object({ type: z.literal('say'), kind: z.enum(MESSAGE_KINDS), text: z.string(), to: memberId.nullish(), taskId: taskId.nullish() }),
  z.object({ type: z.literal('reply'), messageId: z.string().max(20), text: z.string(), settled: z.boolean().optional() }),
  z.object({ type: z.literal('settle'), messageId: z.string().max(20), settled: z.boolean() }),
  z.object({ type: z.literal('setAgreement'), items: planSchema.shape.agreement }),
  z.object({ type: z.literal('proposePlan'), plan: planSchema }),
  z.object({ type: z.literal('acceptPlan'), at: z.number() }),
  z.object({ type: z.literal('dismissPlan') }),
  z.object({ type: z.literal('removeMember'), memberId }),
  z.object({ type: z.literal('resetInvite') }),
]) satisfies z.ZodType<Action>

const newMember = z.object({ name: z.string(), skills: z.string().optional(), agent: z.string().optional() })
export const createSchema = z.object({
  room: z.object({ name: z.string(), event: z.string().optional(), brief: z.string().optional(), endsAt: z.number() }),
  me: newMember,
})
export const joinSchema = z.object({ invite: z.string().max(80), me: newMember })
export const keySchema = z.object({ key: z.string().max(80) })
