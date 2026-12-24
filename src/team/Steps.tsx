import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './ui'

/** Three things to do in order. The next one stands out, and what's done shrinks to its name. */
export function Steps({ invited, connected, decided, copied, onInvite, onConnect, onQuestions, onPlan }: {
  invited: boolean; connected: boolean; decided: boolean; copied: boolean
  onInvite(): void; onConnect(): void; onQuestions(): void; onPlan(): void
}) {
  const steps: { title: string; text: string; done: boolean; does(main: boolean): ReactNode }[] = [
    { title: 'Bring your team in', text: 'Send the link. Nobody needs an account.', done: invited, does: (main) => <Button kind={main ? 'main' : 'plain'} onClick={onInvite}><span aria-live="polite">{copied ? 'Link copied' : 'Copy invite link'}</span></Button> },
    { title: 'Connect your coding agent', text: 'It reads the plan and keeps the board current for you.', done: connected, does: (main) => <Button kind={main ? 'main' : 'plain'} onClick={onConnect}>Connect agent</Button> },
    { title: 'Decide what to build', text: 'Answer a few questions together. Your answers become the plan.', done: decided, does: (main) => <><Button kind={main ? 'main' : 'plain'} onClick={onQuestions}>Start the questions</Button><Button kind="quiet" className="max-sm:-ml-3 md:max-xl:-ml-3" onClick={onPlan}>Skip to the plan</Button></> },
  ]
  const next = steps.findIndex((s) => !s.done)
  return (
    <section aria-label="Getting started" className="mt-8">
      <ol className="grid gap-px overflow-hidden rounded-2xl bg-bone/12 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className={cn('flex gap-3.5 p-5 max-md:data-[done=true]:py-3.5', i === next ? 'bg-[#2c2a28]' : 'bg-[#1d1b1a]')} data-done={s.done}>
            <span aria-hidden className={cn('mt-px grid size-6 shrink-0 place-items-center rounded-full text-sm tnum', s.done ? 'bg-[#4fb6a6] text-soot' : i === next ? 'bg-bone text-soot' : 'border border-bone/40 text-bone/75')}>
              {s.done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col items-start">
              <h2 className={cn('text-[17px] leading-relaxed', s.done && 'text-bone/70')}>{s.title}{s.done && <span className="sr-only">, done</span>}</h2>
              {!s.done && <p className="mt-0.5 text-[15px] leading-snug text-bone/70">{s.text}</p>}
              {!s.done && <div className="mt-auto flex flex-wrap gap-2 pt-4">{s.does(i === next)}</div>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
