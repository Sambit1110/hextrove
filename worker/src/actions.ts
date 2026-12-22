import * as z from 'zod/v4'
import { DRAFTED, KIT, KIT_KEYS, type KitKey } from './kit'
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

/** What an agent asks the team before planning. The descriptions are what make the questions good. */
export const agentQuestionsSchema = z.object({
  questions: z.array(z.object({
    text: z.string().max(LIMITS.question).describe('One clear question about this project, in words a first-time hackathon member understands. Name the real people, data or screens involved.'),
    why: z.string().max(LIMITS.question).describe('What the answer changes: what gets built, how long it takes, or how it’s judged.'),
    many: z.boolean().optional().describe('True only when picking several makes sense, such as which screens to show.'),
    options: z.array(z.object({
      label: z.string().max(80).describe('A real choice for this project, in 10 words or fewer. Put the details in the note.'),
      note: z.string().max(LIMITS.question).describe('One or two plain sentences a person would say out loud: what the team would actually build, about how many hours it takes, and what they give up. No labels such as “Build:” and no recommendation, so people choose for themselves.'),
    })).min(2).max(6).describe('2 to 5 different choices that could each win. No “other”, no “all of the above”, no joke options. People can add their own.'),
  })).min(3).max(LIMITS.questions).describe('6 to 8 questions, most important first. Cover: who exactly it’s for and in what moment; the one thing the demo shows; website, phone app or something else; the approach and tools, matched to the skills in the team list; what’s real and what’s made-up data; what makes it stand out to the judges; and what to leave out.'),
})

/** What an agent drafts for the submission. Too long is refused, because a cut-off sentence would be handed in. */
export const agentKitSchema = z.object({
  ...Object.fromEntries(DRAFTED.map((k) => [k, z.string().max(KIT[k].max).optional().describe(`${KIT[k].label}. ${KIT[k].hint}`)])) as Record<(typeof DRAFTED)[number], z.ZodOptional<z.ZodString>>,
  check: z.array(z.string().max(300)).max(12).describe('What a person still has to do or confirm before handing this in, most important first, each in one short sentence that says what to do. Not a report of what you did. Include what you couldn’t run, claims you only have someone’s word for, numbers without a source, and anything the hackathon’s rules ask for that’s missing. Empty if nothing is left.'),
})

const memberId = z.string().max(20)
const taskId = z.string().max(20)

export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('view') }),
  z.object({ type: z.literal('editRoom'), event: z.string().optional(), brief: z.string().optional(), goal: z.string().optional(), endsAt: z.number().optional() }),
  z.object({ type: z.literal('addTask'), title: z.string(), detail: z.string().optional(), ownerId: memberId.nullish() }),
  z.object({
    type: z.literal('updateTask'), taskId, title: z.string().optional(), detail: z.string().optional(), ownerId: memberId.nullish(),
    status: z.enum(STATUSES).optional(), progress: z.number().optional(), note: z.string().optional(), branch: z.string().optional(),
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
  z.object({ type: z.literal('takeOver'), taskId }),
  z.object({ type: z.literal('setRepo'), url: z.string() }),
  z.object({ type: z.literal('writeKit'), parts: z.partialRecord(z.enum(KIT_KEYS as [KitKey, ...KitKey[]]), z.string()), doubts: z.array(z.string()).max(12).optional(), was: z.number().optional() }),
  z.object({ type: z.literal('clearDoubt'), doubtId: z.string().max(20) }),
  z.object({ type: z.literal('askTeam'), questions: z.array(z.object({
    text: z.string(), why: z.string().optional(), many: z.boolean().optional(), options: z.array(z.object({ label: z.string(), note: z.string().optional() })),
  })) }),
  z.object({ type: z.literal('vote'), questionId: z.string().max(20), options: z.array(z.number()).max(LIMITS.options) }),
  z.object({ type: z.literal('addOption'), questionId: z.string().max(20), label: z.string() }),
  z.object({ type: z.literal('addFeature'), text: z.string() }),
  z.object({ type: z.literal('voteFeature'), featureId: z.string().max(20), on: z.boolean() }),
  z.object({ type: z.literal('removeFeature'), featureId: z.string().max(20) }),
  z.object({ type: z.literal('finishRound'), picks: z.array(z.object({ questionId: z.string().max(20), option: z.number() })).max(LIMITS.questions) }),
  z.object({ type: z.literal('clearRound') }),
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
