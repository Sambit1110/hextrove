import { useContext, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
import { useCopy } from './api'
import { Problem } from './problem'

export function Button({ kind = 'plain', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'main' | 'plain' | 'quiet' }) {
  return (
    <button type="button" {...p} className={cn(
      'inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-5 text-[15px] transition-colors disabled:cursor-default disabled:opacity-45',
      kind === 'main' && 'bg-bone text-soot enabled:hover:bg-white',
      kind === 'plain' && 'border border-bone/30 text-bone enabled:hover:border-bone',
      kind === 'quiet' && 'min-h-9 px-3 text-bone/70 enabled:hover:bg-bone/10 enabled:hover:text-bone',
      className,
    )} />
  )
}

const field = 'w-full rounded-lg border border-bone/20 bg-bone/[.06] px-3.5 text-[16px] text-bone placeholder:text-bone/55 hover:border-bone/40 focus:border-bone focus:outline-none'

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string, hintId: string | undefined) => ReactNode }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="block text-[15px] text-bone">{label}</label>
      {hint && <p id={`${id}-h`} className="mt-0.5 text-sm text-bone/60">{hint}</p>}
      <div className="mt-1.5">{children(id, hint && `${id}-h`)}</div>
    </div>
  )
}
export const Input = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cn(field, 'h-11 [color-scheme:dark]', className)} />
export const Area = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cn(field, 'resize-y py-2.5 leading-relaxed', className)} />
export const Choice = ({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <span className={cn('relative block w-full', className)}>
    <select {...p} className={cn(field, 'h-11 appearance-none truncate pr-10 [color-scheme:dark]')} />
    <svg aria-hidden viewBox="0 0 10 6" className="pointer-events-none absolute right-4 top-1/2 w-2.5 -translate-y-1/2 text-bone/70"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
  </span>
)

/** For things that can't be brought back: the first press asks, the second does it. */
export function Sure({ label, question, run, className, name }: { label: string; question: string; run(): void; className?: string; name?: string }) {
  const [asking, setAsking] = useState(false)
  if (!asking) return <Button kind="quiet" className={className} aria-label={name} onClick={() => setAsking(true)}>{label}</Button>
  return (
    <span role="group" aria-label={question} className="inline-flex flex-wrap items-center">
      <span className="px-1">{question}</span>
      <Button kind="quiet" autoFocus onClick={() => { setAsking(false); run() }}>{label}</Button>
      <Button kind="quiet" onClick={() => setAsking(false)}>Keep</Button>
    </span>
  )
}

/** The browser's own dialog: it traps focus and closes on Escape. */
export function Dialog({ title, onClose, children }: { title: string; onClose(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [from] = useState(() => document.activeElement)
  const problem = useContext(Problem)
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
    // closing it here would fire onClose; leaving the page is enough, so only hand focus back
    return () => { if (from instanceof HTMLElement) from.focus() }
  }, [from])
  return (
    <dialog ref={ref} onClose={onClose} onCancel={onClose} aria-label={title}
      onPointerDown={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="m-auto max-h-[90dvh] w-[min(40rem,calc(100vw-1.5rem))] overflow-auto overscroll-contain rounded-2xl bg-[#211f1d] p-0 text-bone shadow-2xl backdrop:bg-black/60">
      <div className="p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-display text-[1.7rem] leading-tight">{title}</h2>
          <Button kind="quiet" className="-mr-3" onClick={onClose}>Close</Button>
        </div>
        <div className="mt-4">{children}</div>
        {problem && <p role="alert" className="sticky bottom-4 mt-5 rounded-lg bg-[#f3dfb2] px-4 py-3 text-soot shadow-xl">{problem}</p>}
      </div>
    </dialog>
  )
}

export function CopyBlock({ text, label }: { text: string; label: string }) {
  const { copied, copy } = useCopy()
  return (
    <div className="rounded-lg border border-bone/15 bg-black/30">
      <pre className="whitespace-pre-wrap break-words p-3.5 font-mono text-[13px] leading-relaxed text-bone/90" tabIndex={0} aria-label={label}>{text}</pre>
      <div className="flex justify-end border-t border-bone/10 p-2">
        <Button className="min-h-9 px-4" onClick={() => void copy(text)}><span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span></Button>
      </div>
    </div>
  )
}

export function Section({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={className}>
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h2 className="font-display text-[1.45rem] leading-none">{title}</h2>
        {action}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  )
}
