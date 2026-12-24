import { useEffect, useRef, useState } from 'react'
import { ClipboardList, Compass, ListChecks, MessageCircle, NotebookPen } from 'lucide-react'
import { span } from '../../worker/src/model'
import { cn } from '@/lib/utils'
import { goTo } from './go'

const PARTS = [
  { id: 'tasks', name: 'Tasks', icon: ListChecks },
  { id: 'messages', name: 'Messages', icon: MessageCircle },
  { id: 'plan', name: 'Plan', icon: Compass },
  { id: 'code', name: 'Code', icon: null },
  { id: 'notes', name: 'Notes', icon: NotebookPen },
  { id: 'submission', name: 'Submit', icon: ClipboardList },
]

/** The part of the room at the top of the screen. At the very bottom it's the last one, however short it is. */
function useCurrent() {
  const [current, setCurrent] = useState('tasks')
  useEffect(() => {
    let frame = 0
    const read = () => {
      frame = 0
      const tops = PARTS.filter((p) => p.icon).flatMap(({ id }) => {
        const el = document.getElementById(id)
        return el ? [{ id, top: el.getBoundingClientRect().top }] : []
      }).sort((a, b) => a.top - b.top)
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4
      const past = tops.filter((t) => t.top < innerHeight * 0.4)
      setCurrent((atEnd ? tops.at(-1) : past.at(-1))?.id ?? 'tasks')
    }
    const on = () => { frame ||= requestAnimationFrame(read) }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', on); window.removeEventListener('resize', on) }
  }, [])
  return current
}

/** What a screen reader says for a button, since the count is drawn before the name. */
const says = (id: string, name: string, n: number) => (id === 'messages' && n > 0 ? `${name}, ${n} to answer` : undefined)
const Count = ({ n, className }: { n: number; className?: string }) => (
  <span className={cn('grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-full bg-[#e8b04a] px-1 text-xs font-medium text-soot tnum', className)}>{n}</span>
)

/** Jumps around the room: along the bottom on a phone, and along the top of a bigger screen once you scroll. */
export function RoomNav({ left, toAnswer }: { left: number; toAnswer: number }) {
  const current = useCurrent()
  const mark = useRef<HTMLDivElement>(null)
  const [past, setPast] = useState(false)
  useEffect(() => {
    if (!mark.current) return
    const watch = new IntersectionObserver(([e]) => setPast(!e.isIntersecting && e.boundingClientRect.top < 0))
    watch.observe(mark.current)
    return () => watch.disconnect()
  }, [])
  return (
    <>
      <div ref={mark} aria-hidden />
      <nav aria-label="Parts of the room" inert={!past} className={cn('fixed inset-x-0 top-0 z-40 border-b border-bone/12 bg-soot/95 backdrop-blur transition-[translate,opacity] duration-200 max-lg:hidden', !past && '-translate-y-full opacity-0')}>
        <div className="mx-auto flex h-14 max-w-[88rem] items-center justify-between gap-6 px-8">
          <div className="-ml-3 flex">
            {PARTS.map((p) => (
              <button key={p.id} type="button" aria-label={says(p.id, p.name, toAnswer)} onClick={() => goTo(p.id)} className="flex min-h-9 items-center gap-2 rounded-full px-3 text-[15px] text-bone/75 transition-colors hover:bg-bone/10 hover:text-bone">
                {p.name}{p.id === 'messages' && toAnswer > 0 && <Count n={toAnswer} />}
              </button>
            ))}
          </div>
          <p className="text-[15px] text-bone/75 tnum">{left > 0 ? <><span className="font-display text-[1.3rem] text-bone">{span(left)}</span> left</> : 'Time’s up'}</p>
        </div>
      </nav>

      <nav aria-label="Parts of the room" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-bone/15 bg-[#1b1a18] pb-[env(safe-area-inset-bottom)] lg:hidden">
        {PARTS.map(({ id, name, icon: Icon }) => Icon && (
          <button key={id} type="button" aria-label={says(id, name, toAnswer)} aria-current={current === id ? 'true' : undefined} onClick={() => goTo(id)}
            className={cn('flex h-15 flex-col items-center justify-center gap-1 text-xs transition-colors focus-visible:-outline-offset-2', current === id ? 'text-bone' : 'text-bone/60')}>
            <span className={cn('relative rounded-full px-4 py-0.5 transition-colors', current === id && 'bg-bone/15')}>
              <Icon aria-hidden className="size-5" strokeWidth={1.6} />
              {id === 'messages' && toAnswer > 0 && <Count n={toAnswer} className="absolute -right-0.5 -top-1" />}
            </span>
            {name}
          </button>
        ))}
      </nav>
    </>
  )
}
