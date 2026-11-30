import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { COMMISSION_FORM_KEY } from '@/data/site'

/* Pieces shared by the sentence-style request forms (Commission, Students). */

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Two working days from now, as a weekday name: the promise we make on the confirmation. */
export function replyBy(now = new Date()) {
  const d = new Date(now)
  let added = 0
  while (added < 2) {
    d.setDate(d.getDate() + 1)
    if (d.getDay() !== 0 && d.getDay() !== 6) added++
  }
  return d.toLocaleDateString('en-GB', { weekday: 'long' })
}


/** Sends a request to the site owner's inbox (Web3Forms). Only an explicit success counts. */
export async function sendBrief(fields: Record<string, string | boolean>): Promise<void> {
  if (!COMMISSION_FORM_KEY) throw new Error('Form not connected')
  const res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ access_key: COMMISSION_FORM_KEY, from_name: 'Hextrove website', botcheck: false, ...fields }),
  })
  const json: { success?: boolean; message?: string } = await res.json().catch(() => ({}))
  if (!res.ok || json.success !== true) throw new Error(json.message || `HTTP ${res.status}`)
}

/** Underlined blank in the sentence. Inputs inherit the serif size so they read as part of the text. */
export const blank =
  'leading-[1.3] min-w-0 max-w-full appearance-none rounded-none border-0 border-b border-graphite/35 bg-transparent px-0 pb-0.5 font-display text-[1em] text-soot outline-none transition-colors placeholder:text-[#b3b0a9] hover:border-graphite focus:border-soot aria-[invalid=true]:border-[#9a3b2e]'

export function Blank({ id, label, error, block, children }: { id: string; label: string; error?: string; block?: boolean; children: ReactNode }) {
  return (
    <span className={cn(block ? 'mb-2 block' : 'inline-block max-w-full align-baseline', error && 'text-[#9a3b2e]')}>
      <label htmlFor={id} className="sr-only">{label}</label>
      {children}
    </span>
  )
}

/** Sizes an input to its own text (or placeholder) with an invisible twin, so blanks never leave gaps. */
export function Fit({ text, children }: { text: string; children: ReactNode }) {
  return (
    <span className="inline-grid max-w-full align-baseline">
      <span aria-hidden className="invisible col-start-1 row-start-1 overflow-hidden whitespace-pre pb-0.5 pr-[0.15em] font-display leading-[1.3]">{text}</span>
      {children}
    </span>
  )
}

/** A native select (keyboard, screen readers, phone pickers) laid invisibly over text that reads as part of the sentence. */
export function Select({ id, value, onChange, options }: { id: string; value: string; onChange(v: string): void; options: [string, string][] }) {
  const label = options.find(([v]) => v === value)?.[1] ?? ''
  return (
    <span className="group relative inline-flex max-w-full items-baseline gap-[0.18em] leading-[1.3] border-b border-graphite/35 pb-0.5 text-soot transition-colors hover:border-graphite focus-within:border-soot has-[:focus-visible]:outline has-[:focus-visible]:outline-1 has-[:focus-visible]:outline-offset-4">
      <span aria-hidden>{label}</span>
      <svg aria-hidden viewBox="0 0 10 6" className="w-[0.42em] self-center text-graphite transition-transform group-hover:translate-y-[0.06em]">
        <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0 focus:outline-none">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </span>
  )
}
