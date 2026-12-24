import { useMemo, useState } from 'react'
import { milestones, span, type Room } from '../../worker/src/model'
import { cn } from '@/lib/utils'

/** The colour of the sky at each hour, so the line shows the night the team is about to work through. */
const SKY = [
  '#141a2c', '#131829', '#131829', '#171c30', '#262540', '#5b3f57', '#b76f52', '#e0a868',
  '#d9c9a4', '#b9c8cc', '#aec4cd', '#a9c2ce', '#a9c2ce', '#aac2cc', '#b0c3c9', '#bdc3bd',
  '#d0bd98', '#dba468', '#c27355', '#75475a', '#3a3150', '#222440', '#191f35', '#151b2e',
]

export const skyAt = (t: number) => SKY[new Date(t).getHours()]

/** A stretch of night as a left-to-right gradient. */
export function skyOver(startsAt: number, endsAt: number) {
  const total = endsAt - startsAt
  const stops = Math.min(72, Math.max(6, Math.round(total / 3_600_000)))
  return `linear-gradient(to right, ${Array.from({ length: stops + 1 }, (_, i) => SKY[new Date(startsAt + (total * i) / stops).getHours()]).join(', ')})`
}

const clock = (t: number, long: boolean) =>
  new Date(t).toLocaleString(undefined, { hour: 'numeric', minute: '2-digit', ...(long && { weekday: 'short' }) })

/** Pass `onScrub` to let people drag through time, as the home page's sample night does. */
export function NightLine({ room, now, onScrub }: { room: Pick<Room, 'startsAt' | 'endsAt'>; now: number; onScrub?(t: number): void }) {
  const { startsAt, endsAt } = room
  const background = useMemo(() => skyOver(startsAt, endsAt), [startsAt, endsAt])
  const pos = (t: number) => Math.min(100, Math.max(0, ((t - startsAt) / (endsAt - startsAt)) * 100))
  const marks = milestones(room)
  const next = marks.find((m) => m.at > now)
  const long = endsAt - startsAt > 20 * 3_600_000
  const over = now >= endsAt
  // the line above already says what's next, so on a phone the full list waits until it's asked for
  const [all, setAll] = useState(!!onScrub)

  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-display text-[clamp(2.6rem,7vw,4.6rem)] leading-none tnum">{over ? 'Time’s up' : span(endsAt - now)}</span>
        {!over && <span className="text-bone/70">{next && next.id !== 'deadline' ? <>left. <span className="text-bone">{next.name}</span> in {span(next.at - now)}.</> : 'left until you submit.'}</span>}
      </p>

      <div className={cn('relative mt-5', onScrub ? 'h-20' : 'h-11')}>
      <div className="absolute inset-0 overflow-hidden rounded-md" style={{ background }} aria-hidden>
        <span className="absolute inset-y-0 left-0 bg-[#151413]/70" style={{ width: `${pos(now)}%` }} />
        {marks.slice(0, 3).map((m) => (
          <span key={m.id} className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-soot" style={{ left: `${pos(m.at)}%` }} />
        ))}
        {!over && <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_14px_3px_rgba(255,255,255,.55)]" style={{ left: `clamp(1px, ${pos(now)}%, calc(100% - 1px))` }} />}
      </div>
      {onScrub && (
        <>
          <span aria-hidden className="pointer-events-none absolute top-1/2 grid h-12 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-soot shadow-lg" style={{ left: `${pos(now)}%` }}>
            <svg viewBox="0 0 12 12" className="w-3.5"><path d="M4 2.5 1 6l3 3.5M8 2.5 11 6 8 9.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <input type="range" min={startsAt} max={endsAt - 60_000} step={600_000} value={now} onChange={(e) => onScrub(Number(e.target.value))}
            aria-label="Time of night" aria-valuetext={`${clock(now, true)}, ${span(endsAt - now)} left`}
            className="peer absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0" />
          <span aria-hidden className="pointer-events-none absolute -inset-1 rounded-lg peer-focus-visible:ring-2 peer-focus-visible:ring-bone" />
        </>
      )}
      </div>

      {!onScrub && <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="-ml-1 mt-1 min-h-10 rounded px-1 text-[15px] text-bone/70 underline decoration-bone/30 underline-offset-4 sm:hidden">{all ? 'Hide the times' : 'See all the times'}</button>}
      <ol className={cn('mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[15px] sm:grid-cols-4 xl:grid-cols-[50fr_30fr_12fr_8fr] xl:gap-x-0 xl:text-right', !all && 'max-sm:hidden')}>
        {marks.map((m) => (
          <li key={m.id} title={m.why} className={cn('leading-snug', m.at <= now ? 'text-bone/60' : m === next ? 'text-bone' : 'text-bone/70')}>
            {m.name}
            <span className="block text-sm tnum">{m.at <= now ? <><s>{clock(m.at, long)}</s> passed</> : clock(m.at, long)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
