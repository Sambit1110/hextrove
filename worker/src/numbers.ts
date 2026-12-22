import * as z from 'zod/v4'

export const visitSchema = z.object({
  page: z.enum(['home', 'team', 'invite', 'hexdrop', 'contact']),
  /** From a link we shared, such as /?from=hacksprint. */
  from: z.string().toLowerCase().regex(/^[a-z0-9-]{1,30}$/).optional().catch(undefined),
})
export const feedbackSchema = z.object({ text: z.string().trim().min(1).max(2000), replyTo: z.string().trim().max(120).default('') })

export type Count = 'room_started' | 'room_has_team' | 'joined' | 'agent_connected' | 'plan_accepted' | 'questions_finished' | 'task_taken_over' | 'repo_added' | 'submission_drafted' | 'used_near_deadline' | `visit_${z.infer<typeof visitSchema>['page']}` | `from_${string}`

const LINKS_A_DAY = 50
const FEEDBACK_A_DAY = 200
const today = () => new Date().toISOString().slice(0, 10)

/** Adds one to today's total. Counting must never break what someone is doing, so it only logs when it fails. */
export async function count(env: Env, what: Count): Promise<void> {
  try {
    // link names come from the address bar, so only so many new ones fit in a day
    await env.NUMBERS.prepare(`
      INSERT INTO counts (day, what, n) SELECT ?1, ?2, 1
      WHERE ?2 NOT LIKE 'from\\_%' ESCAPE '\\'
        OR EXISTS (SELECT 1 FROM counts WHERE day = ?1 AND what = ?2)
        OR (SELECT count(*) FROM counts WHERE day = ?1 AND what LIKE 'from\\_%' ESCAPE '\\') < ${LINKS_A_DAY}
      ON CONFLICT (day, what) DO UPDATE SET n = n + 1`).bind(today(), what).run()
  } catch (e) {
    console.error('count', what, e instanceof Error ? e.message : e)
  }
}

/** Keeps a message for a year. False when today's are used up. */
export async function saveFeedback(env: Env, f: z.infer<typeof feedbackSchema>): Promise<boolean> {
  const now = new Date()
  const [, saved] = await env.NUMBERS.batch([
    env.NUMBERS.prepare('DELETE FROM feedback WHERE at < ?').bind(new Date(now.getTime() - 365 * 86_400_000).toISOString()),
    env.NUMBERS.prepare('INSERT INTO feedback (at, text, reply_to) SELECT ?1, ?2, ?3 WHERE (SELECT count(*) FROM feedback WHERE at >= ?4) < ?5')
      .bind(now.toISOString(), f.text, f.replyTo, today(), FEEDBACK_A_DAY),
  ])
  return saved.meta.changes > 0
}
