import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent as RPointerEvent } from 'react'
import { AnimatePresence, LayoutGroup, animate, motion, useInView, useMotionValue, useSpring, useTransform } from 'motion/react'
import { CATEGORIES, STATUS_LABEL, ago, briefFor, sortIdeas, useIdeas, type Idea, type IdeaCategory, type SortMode } from '@/data/ideas'
import { cn } from '@/lib/utils'
import { Drawer } from './ui/drawer'
import { GiantTitle, Reveal } from './Motion'
import { IdeaField } from './IdeaField'

const EASE = [0.2, 0.7, 0.2, 1] as const
const HEX = 'M12 1 L22 6.75 V18.25 L12 24 L2 18.25 V6.75 Z'

export function focusIdeaForm() {
  document.getElementById('ideas')?.scrollIntoView({ behavior: 'smooth' })
  window.setTimeout(() => document.getElementById('idea-title')?.focus({ preventScroll: true }), 700)
}

/* ====================================================================== section */

export function Ideas() {
  const { ideas, voted, building, vote, toggleBuild, add, stats } = useIdeas()
  const [mode, setMode] = useState<SortMode>('top')
  const [cat, setCat] = useState<IdeaCategory | 'All'>('All')
  const [open, setOpen] = useState<Idea | null>(null)
  const [fresh, setFresh] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(t)
  }, [toast])

  const list = sortIdeas(cat === 'All' ? ideas : ideas.filter((i) => i.category === cat), mode)
  const live = open ? ideas.find((i) => i.id === open.id) ?? open : null

  return (
    <section id="ideas" data-title="Ideas" className="relative overflow-hidden bg-soot pb-28 text-bone">
      <IdeaField />

      <div className="relative">
        <div className="px-5 pt-10">
          <Reveal y={12} className="ui grid grid-cols-2 md:grid-cols-4">
            <span className="tnum">03</span>
            <span className="hidden md:block">Ideas (from you)</span>
            <span className="hidden text-right text-bone/50 md:block">Suggest, vote, build</span>
            <span className="text-right text-bone/50">Free for anyone to use</span>
          </Reveal>
        </div>

        <GiantTitle text="Ideas (from you)" className="mt-14 px-4 text-[clamp(2.8rem,10.5vw,10.5rem)] text-bone" />

        <Reveal className="mx-auto mt-6 max-w-xl px-5 text-center text-lg font-light leading-relaxed text-bone/70">
          Got an app you wish existed? Post it here. Vote for the ones you want. We build the favourites, and every idea on this board is free for anyone to take and build themselves.
        </Reveal>

        {ideas.length > 0 && <>
        <Ticker ideas={ideas} />

        <div className="mx-auto mt-4 grid max-w-6xl grid-cols-3 gap-4 px-5">
          <Stat label="Ideas posted" value={stats.ideas} />
          <Stat label="Votes cast" value={stats.votes} />
          <Stat label="People building" value={stats.builders} />
        </div>
        </>}

        <div className="mx-auto mt-16 grid max-w-7xl gap-10 px-5 lg:grid-cols-[minmax(0,380px)_1fr] lg:gap-14">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <IdeaForm onAdd={(input) => {
              const idea = add(input)
              setMode('new'); setCat('All'); setFresh(idea.id)
              setToast('Idea posted. Your vote is already on it.')
              window.setTimeout(() => setFresh(null), 2400)
            }} />
          </div>

          <div>
            <Controls mode={mode} setMode={setMode} cat={cat} setCat={setCat} />
            <LayoutGroup>
              <motion.ul layout className="mt-6 space-y-4">
                <AnimatePresence mode="popLayout" initial={false}>
                  {list.map((idea, i) => (
                    <IdeaCard
                      key={idea.id}
                      idea={idea}
                      rank={mode === 'top' ? i + 1 : null}
                      voted={voted.includes(idea.id)}
                      mine={building.includes(idea.id)}
                      fresh={fresh === idea.id}
                      onVote={() => vote(idea.id)}
                      onOpen={() => setOpen(idea)}
                    />
                  ))}
                </AnimatePresence>
              </motion.ul>
              {list.length === 0 && (
                <motion.div layout className="border border-dashed border-bone/20 px-6 py-14 text-center">
                  <p className="serif-giant text-3xl">Nothing here yet</p>
                  <p className="mt-3 font-light text-bone/60">{ideas.length ? 'Post an idea in this category.' : 'Post the first idea.'}</p>
                  <button type="button" onClick={focusIdeaForm} className="ui mt-6 border-b border-bone pb-0.5">Post an idea</button>
                </motion.div>
              )}
            </LayoutGroup>
          </div>
        </div>

        <p className="ui mx-auto mt-16 max-w-xl px-5 text-center text-bone/60">
          Preview: ideas and votes are saved in this browser only. Connect a database to share them with everyone.
        </p>
      </div>

      <IdeaDrawer
        idea={live}
        onClose={() => setOpen(null)}
        building={live ? building.includes(live.id) : false}
        voted={live ? voted.includes(live.id) : false}
        onBuild={() => live && toggleBuild(live.id)}
        onVote={() => live && vote(live.id)}
        onCopied={() => setToast('Brief copied. Go build it.')}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="ui fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 bg-bone px-5 py-3 text-soot"
          >
            <svg viewBox="0 0 24 25" className="size-3.5"><path d={HEX} fill="currentColor" /></svg>{toast}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

/* ====================================================================== ticker + stats */

function Ticker({ ideas }: { ideas: Idea[] }) {
  const items = [...ideas].sort((a, b) => b.createdAt - a.createdAt).slice(0, 10)
  const row = items.map((i) => (
    <span key={i.id} className="flex shrink-0 items-center gap-6 pr-6">
      <svg viewBox="0 0 24 25" className="size-2.5 text-bone/60"><path d={HEX} fill="currentColor" /></svg>
      <span className="serif-giant whitespace-nowrap text-xl text-bone/80">{i.title}</span>
      <span className="ui text-bone/60 tnum">{i.votes} votes</span>
    </span>
  ))
  return (
    <div className="hx-marquee group relative mt-14 overflow-hidden border-y border-bone/10 py-4" aria-label="Latest ideas">
      <div className="flex w-max group-hover:[animation-play-state:paused]" style={{ animation: 'hx-marquee 48s linear infinite' }}>
        <div className="flex">{row}</div>
        <div className="flex" aria-hidden>{row}</div>
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-soot to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-soot to-transparent" />
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { once: true, margin: '-10% 0px' })
  const [n, setN] = useState(0)
  const shown = useRef(0)
  useEffect(() => {
    if (!seen) return
    const c = animate(shown.current, value, { duration: shown.current === 0 ? 1.8 : 0.5, ease: EASE, onUpdate: (v) => { shown.current = v; setN(Math.round(v)) } })
    return () => c.stop()
  }, [seen, value])
  return (
    <div ref={ref} className="border-t border-bone/15 pt-4 text-center md:text-left">
      <p className="serif-giant text-[clamp(2rem,5vw,4rem)] tnum">{n.toLocaleString()}</p>
      <p className="ui mt-1 text-bone/50">{label}</p>
    </div>
  )
}

/* ====================================================================== controls */

function Controls({ mode, setMode, cat, setCat }: { mode: SortMode; setMode: (m: SortMode) => void; cat: IdeaCategory | 'All'; setCat: (c: IdeaCategory | 'All') => void }) {
  const modes: { id: SortMode; label: string }[] = [{ id: 'top', label: 'Top' }, { id: 'new', label: 'New' }, { id: 'building', label: 'Being built' }]
  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Sort ideas" className="relative flex w-fit border border-bone/15 p-1">
        {modes.map((m) => (
          <button key={m.id} role="tab" aria-selected={mode === m.id} type="button" onClick={() => setMode(m.id)}
            className={cn('ui relative px-4 py-2 transition-colors', mode === m.id ? 'text-soot' : 'text-bone/60 hover:text-bone')}>
            {mode === m.id && <motion.span layoutId="hx-sort" className="absolute inset-0 bg-bone" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
            <span className="relative">{m.label}</span>
          </button>
        ))}
      </div>
      <div role="radiogroup" aria-label="Filter by category" className="flex flex-wrap gap-2">
        {(['All', ...CATEGORIES] as const).map((c) => (
          <button key={c} role="radio" aria-checked={cat === c} type="button" onClick={() => setCat(c)}
            className={cn('ui relative border px-3 py-1.5 transition-colors', cat === c ? 'border-bone text-bone' : 'border-bone/15 text-bone/50 hover:border-bone/40 hover:text-bone')}>
            {cat === c && <motion.span layoutId="hx-cat" className="absolute inset-0 bg-bone/10" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
            <span className="relative">{c}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ====================================================================== idea card */

function IdeaCard({ idea, rank, voted, mine, fresh, onVote, onOpen }: {
  idea: Idea; rank: number | null; voted: boolean; mine: boolean; fresh: boolean; onVote: () => void; onOpen: () => void
}) {
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const srx = useSpring(rx, { stiffness: 200, damping: 20 })
  const sry = useSpring(ry, { stiffness: 200, damping: 20 })
  const cardRef = useRef<HTMLLIElement>(null)

  const box = useRef<{ x: number; y: number; w: number; h: number } | null>(null)
  const enter = (e: RPointerEvent) => {
    if (e.pointerType !== 'mouse' || !cardRef.current) return
    const r = cardRef.current.getBoundingClientRect()
    box.current = { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height }
  }
  const move = (e: RPointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const el = cardRef.current
    const r = box.current
    if (!el || !r) return
    const px = Math.min(1, Math.max(0, (e.pageX - r.x) / r.w))
    const py = Math.min(1, Math.max(0, (e.pageY - r.y) / r.h))
    rx.set((0.5 - py) * 5)
    ry.set((px - 0.5) * 7)
    el.style.setProperty('--gx', `${px * 100}%`)
    el.style.setProperty('--gy', `${py * 100}%`)
  }
  const leave = () => { box.current = null; rx.set(0); ry.set(0) }

  return (
    <motion.li
      ref={cardRef}
      layout
      initial={{ opacity: 0, y: 40, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.25 } }}
      transition={{ layout: { type: 'spring', stiffness: 260, damping: 30 }, duration: 0.6, ease: EASE }}
      style={{ rotateX: srx, rotateY: sry, transformPerspective: 1000 } as unknown as CSSProperties}
      onPointerEnter={enter}
      onPointerMove={move}
      onPointerLeave={leave}
      className={cn('group relative list-none border bg-[#1a1917] transition-colors duration-300', fresh ? 'border-bone' : 'border-bone/10 hover:border-bone/30')}
    >
      <span aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: 'radial-gradient(420px circle at var(--gx, 50%) var(--gy, 50%), rgba(236,235,231,.09), transparent 45%)' }} />
      {fresh && <motion.span aria-hidden className="pointer-events-none absolute inset-0 border border-bone" initial={{ opacity: 1, scale: 1 }} animate={{ opacity: 0, scale: 1.04 }} transition={{ duration: 1.4, repeat: 1 }} />}

      <div className="relative grid grid-cols-[1fr_auto] gap-5 p-5 md:p-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {rank !== null && rank <= 3 && <span className="serif-giant text-2xl text-bone/50 tnum">#{rank}</span>}
            <StatusPill status={idea.status} />
            <span className="ui text-bone/60">{idea.category}</span>
          </div>
          <button type="button" onClick={onOpen} className="mt-3 block text-left">
            <h3 className="serif-giant text-[clamp(1.3rem,2.2vw,1.9rem)] leading-[1.05] text-bone transition-transform duration-500 group-hover:translate-x-1">{idea.title}</h3>
          </button>
          <p className="mt-3 max-w-2xl font-light leading-relaxed text-bone/65">{idea.pitch}</p>
          <div className="ui mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-bone/60">
            <span>{idea.author}, {ago(idea.createdAt)}</span>
            <span className="flex items-center gap-1.5">
              <BuildersDots n={idea.builders} />
              <span className="tnum">{idea.builders} building</span>
              {mine && <span className="text-bone">incl. you</span>}
            </span>
            <button type="button" onClick={onOpen} className="group/btn flex items-center gap-2 border-b border-bone/40 pb-0.5 text-bone hover:border-bone">
              Take this idea
              <motion.span className="inline-block" animate={{ x: [0, 3, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}>›</motion.span>
            </button>
          </div>
        </div>
        <VoteButton votes={idea.votes} voted={voted} onVote={onVote} title={idea.title} />
      </div>
    </motion.li>
  )
}

function StatusPill({ status }: { status: Idea['status'] }) {
  if (status === 'open') return null
  return (
    <span className={cn('ui flex items-center gap-2 border px-2 py-1', status === 'shipped' ? 'border-bone bg-bone text-soot' : 'border-bone/30 text-bone')}>
      {status === 'building' && (
        <span className="relative flex size-1.5">
          <span className="absolute inset-0 animate-ping rounded-full bg-bone" />
          <span className="relative size-1.5 rounded-full bg-bone" />
        </span>
      )}
      {STATUS_LABEL[status]}
    </span>
  )
}

function BuildersDots({ n }: { n: number }) {
  const shown = Math.min(n, 4)
  return (
    <span className="flex -space-x-1" aria-hidden>
      {Array.from({ length: shown }).map((_, i) => (
        <svg key={i} viewBox="0 0 24 25" className="size-3.5" style={{ opacity: 1 - i * 0.18 }}>
          <path d={HEX} fill="#151413" stroke="currentColor" />
        </svg>
      ))}
    </span>
  )
}

/* ====================================================================== vote button with burst + rolling count */

function VoteButton({ votes, voted, onVote, title }: { votes: number; voted: boolean; onVote: () => void; title: string }) {
  const [bursts, setBursts] = useState<number[]>([])
  const [dir, setDir] = useState(1)
  const click = () => {
    setDir(voted ? -1 : 1)
    if (!voted) {
      const id = Date.now()
      setBursts((b) => [...b, id])
      window.setTimeout(() => setBursts((b) => b.filter((x) => x !== id)), 900)
    }
    onVote()
  }
  return (
    <motion.button
      type="button"
      onClick={click}
      whileTap={{ scale: 0.86 }}
      aria-pressed={voted}
      aria-label={`${voted ? 'Remove vote from' : 'Vote for'} ${title}, ${votes} votes`}
      className="relative flex w-16 flex-col items-center self-start pt-1"
    >
      <span className="relative grid size-14 place-items-center">
        <motion.svg viewBox="0 0 24 25" className="absolute inset-0 size-full" animate={voted ? { rotate: [0, 60, 0] } : { rotate: 0 }} transition={{ duration: 0.6, ease: EASE }}>
          <path d={HEX} fill={voted ? '#ecebe7' : 'transparent'} stroke="#ecebe7" strokeOpacity={voted ? 1 : 0.4} strokeWidth="1" className="transition-[fill,stroke-opacity] duration-300" />
        </motion.svg>
        <motion.svg viewBox="0 0 24 24" className={cn('relative size-5', voted ? 'text-soot' : 'text-bone')} animate={voted ? { y: [0, -4, 0] } : { y: 0 }} transition={{ duration: 0.45 }}>
          <path d="M12 5 L19 13 H14.5 V19 H9.5 V13 H5 Z" fill="currentColor" />
        </motion.svg>
        <AnimatePresence>
          {bursts.map((b) => (
            <span key={b} className="pointer-events-none absolute inset-0">
              {Array.from({ length: 8 }).map((_, i) => {
                const a = (i / 8) * Math.PI * 2
                return (
                  <motion.svg key={i} viewBox="0 0 24 25" className="absolute left-1/2 top-1/2 size-2.5 text-bone"
                    initial={{ x: '-50%', y: '-50%', scale: 0, opacity: 1 }}
                    animate={{ x: `calc(-50% + ${Math.cos(a) * 38}px)`, y: `calc(-50% + ${Math.sin(a) * 38}px)`, scale: [0, 1.2, 0.6], opacity: [1, 1, 0], rotate: 120 }}
                    transition={{ duration: 0.75, ease: EASE }}>
                    <path d={HEX} fill="currentColor" />
                  </motion.svg>
                )
              })}
              <motion.span className="absolute inset-0 rounded-full border border-bone" initial={{ scale: 0.6, opacity: 0.8 }} animate={{ scale: 1.8, opacity: 0 }} transition={{ duration: 0.6 }} />
            </span>
          ))}
        </AnimatePresence>
      </span>
      <span className="relative mt-2 h-5 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={votes} className="ui block tnum text-bone"
            initial={{ y: dir > 0 ? '100%' : '-100%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            exit={{ y: dir > 0 ? '-100%' : '100%', opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE }}>
            {votes}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.button>
  )
}

/* ====================================================================== submit form */

function IdeaForm({ onAdd }: { onAdd: (i: { title: string; pitch: string; category: IdeaCategory; author: string }) => void }) {
  const [title, setTitle] = useState('')
  const [pitch, setPitch] = useState('')
  const [category, setCategory] = useState<IdeaCategory>('Productivity')
  const [author, setAuthor] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [done, setDone] = useState(false)
  const [burst, setBurst] = useState(0)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (title.trim().length < 6) next.title = 'Give it a title of at least 6 characters'
    if (pitch.trim().length < 20) next.pitch = 'Add a sentence or two about what it does'
    setErrors(next)
    if (Object.keys(next).length) return
    onAdd({ title: title.trim(), pitch: pitch.trim(), category, author: author.trim() || 'Anonymous' })
    setTitle(''); setPitch(''); setAuthor('')
    setDone(true); setBurst((b) => b + 1)
    window.setTimeout(() => setDone(false), 2200)
  }

  const field = 'w-full border-b border-bone/20 bg-transparent py-2.5 text-[17px] font-light text-bone placeholder:text-bone/45 focus:border-bone focus:outline-none transition-colors'

  return (
    <Reveal>
      <form onSubmit={submit} noValidate className="relative overflow-hidden border border-bone/15 bg-[#1a1917] p-6 md:p-7">
        <motion.span aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-40 text-bone/[0.06]"
          animate={{ rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}>
          <svg viewBox="0 0 24 25" className="size-full"><path d={HEX} fill="none" stroke="currentColor" strokeWidth=".4" /></svg>
        </motion.span>

        <p className="ui text-bone/50">Suggest an idea</p>
        <p className="serif-giant mt-3 text-3xl leading-none md:text-4xl">What app should exist?</p>

        <div className="mt-8 space-y-6">
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="idea-title" className="ui text-bone/50">Title</label>
              <Counter n={title.length} max={70} />
            </div>
            <input id="idea-title" value={title} maxLength={70} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Split bills without the awkward maths"
              aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? 'err-title' : undefined} className={field} />
            <FieldError id="err-title" msg={errors.title} />
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="idea-pitch" className="ui text-bone/50">What it does</label>
              <Counter n={pitch.length} max={220} />
            </div>
            <textarea id="idea-pitch" value={pitch} maxLength={220} rows={3} onChange={(e) => setPitch(e.target.value)} placeholder="Who is it for, and what problem goes away?"
              aria-invalid={Boolean(errors.pitch)} aria-describedby={errors.pitch ? 'err-pitch' : undefined} className={cn(field, 'resize-none')} />
            <FieldError id="err-pitch" msg={errors.pitch} />
          </div>
          <fieldset>
            <legend className="ui text-bone/50">Category</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <label key={c} className={cn('ui relative cursor-pointer border px-3 py-1.5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-1',
                  category === c ? 'border-bone text-soot' : 'border-bone/20 text-bone/60 hover:text-bone')}>
                  <input type="radio" name="idea-cat" value={c} checked={category === c} onChange={() => setCategory(c)} className="sr-only" />
                  {category === c && <motion.span layoutId="hx-form-cat" className="absolute inset-0 bg-bone" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span className="relative">{c}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="idea-author" className="ui text-bone/50">Your name (optional)</label>
            <input id="idea-author" value={author} maxLength={40} onChange={(e) => setAuthor(e.target.value)} placeholder="Shown on the board" autoComplete="given-name" className={field} />
          </div>
        </div>

        <p className="ui mt-6 text-bone/60">Ideas posted here are free for anyone to build</p>

        <div className="relative mt-5">
          <motion.button type="submit" whileTap={{ scale: 0.97 }} className="ui relative w-full overflow-hidden bg-bone py-4 text-soot">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={done ? 'done' : 'idle'} className="flex items-center justify-center gap-2"
                initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -18, opacity: 0 }} transition={{ duration: 0.3 }}>
                {done ? <>Posted <span aria-hidden>✓</span></> : 'Post idea'}
              </motion.span>
            </AnimatePresence>
          </motion.button>
          <AnimatePresence>
            {burst > 0 && done && (
              <span key={burst} className="pointer-events-none absolute left-1/2 top-1/2">
                {Array.from({ length: 14 }).map((_, i) => {
                  const a = (i / 14) * Math.PI * 2
                  const d = 60 + (i % 3) * 26
                  return (
                    <motion.svg key={i} viewBox="0 0 24 25" className="absolute size-3 text-bone"
                      initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                      animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d - 20, scale: [0, 1, 0.4], opacity: [1, 1, 0], rotate: 180 }}
                      transition={{ duration: 1, ease: EASE }}>
                      <path d={HEX} fill={i % 2 ? 'currentColor' : 'none'} stroke="currentColor" />
                    </motion.svg>
                  )
                })}
              </span>
            )}
          </AnimatePresence>
        </div>
      </form>
    </Reveal>
  )
}

function Counter({ n, max }: { n: number; max: number }) {
  const r = 7
  const c = 2 * Math.PI * r
  return (
    <span className="ui flex items-center gap-2 text-bone/60 tnum">
      {n > 0 && <span>{max - n}</span>}
      <svg viewBox="0 0 18 18" className="size-4 -rotate-90" aria-hidden>
        <circle cx="9" cy="9" r={r} fill="none" stroke="currentColor" strokeOpacity=".25" />
        <motion.circle cx="9" cy="9" r={r} fill="none" stroke="currentColor" strokeDasharray={c} animate={{ strokeDashoffset: c - (n / max) * c }} transition={{ duration: 0.3 }} />
      </svg>
    </span>
  )
}

function FieldError({ id, msg }: { id: string; msg?: string }) {
  return (
    <AnimatePresence>
      {msg && (
        <motion.p id={id} className="ui mt-2 text-bone" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
          {msg}
        </motion.p>
      )}
    </AnimatePresence>
  )
}

/* ====================================================================== take-this-idea drawer (21st.dev drawer) */

function IdeaDrawer({ idea, onClose, building, voted, onBuild, onVote, onCopied }: {
  idea: Idea | null; onClose: () => void; building: boolean; voted: boolean; onBuild: () => void; onVote: () => void; onCopied: () => void
}) {
  const [copied, setCopied] = useState(false)
  const last = useRef<Idea | null>(null)
  if (idea) last.current = idea
  const shown = idea ?? last.current
  const progress = useMotionValue(0)
  const width = useTransform(progress, (v) => `${v}%`)

  useEffect(() => {
    if (!shown) return
    progress.set(0)
    const c = animate(progress, Math.min(100, (shown.votes / 250) * 100), { duration: 1.2, ease: EASE, delay: 0.3 })
    return () => c.stop()
  }, [shown?.id, shown?.votes, progress, shown])

  const copy = async () => {
    if (!shown) return
    try {
      await navigator.clipboard.writeText(briefFor(shown))
      setCopied(true); onCopied()
      window.setTimeout(() => setCopied(false), 1800)
    } catch { setCopied(false) }
  }

  return (
    <Drawer open={Boolean(idea)} onOpenChange={(o) => { if (!o) onClose() }} title="Take this idea" description="Free to build. No permission or credit needed." width={520} closeLabel="Close">
      {shown && (
        <div className="space-y-8 py-4">
          <div>
            <p className="ui text-ash">{shown.category} · suggested by {shown.author}</p>
            <h3 className="serif-giant mt-3 text-4xl leading-[1.02] text-graphite">{shown.title}</h3>
            <p className="mt-4 text-lg font-light leading-relaxed text-graphite">{shown.pitch}</p>
          </div>

          <div>
            <div className="ui flex justify-between text-ash"><span>Community demand</span><span className="tnum text-graphite">{shown.votes} votes</span></div>
            <div className="mt-2 h-px bg-line"><motion.div className="h-px bg-graphite" style={{ width }} /></div>
            <p className="ui mt-2 text-ash">{shown.builders} {shown.builders === 1 ? 'person is' : 'people are'} building their own version</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={onVote} className={cn('ui border py-3.5 transition-colors', voted ? 'border-graphite bg-graphite text-bone' : 'border-line text-graphite hover:border-graphite')}>
              {voted ? 'Voted ✓' : 'Vote for it'}
            </button>
            <button type="button" onClick={onBuild} className={cn('ui border py-3.5 transition-colors', building ? 'border-graphite bg-graphite text-bone' : 'border-line text-graphite hover:border-graphite')}>
              {building ? "You're building this ✓" : "I'm building this"}
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <p className="ui text-ash">Starter brief</p>
              <button type="button" onClick={copy} className="ui border-b border-graphite pb-0.5 text-graphite">{copied ? 'Copied ✓' : 'Copy brief'}</button>
            </div>
            <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap bg-paper p-4 font-mono text-[12px] leading-relaxed text-graphite">{briefFor(shown)}</pre>
          </div>

          <p className="ui text-ash">Every idea on the Hextrove board is released under CC0. Build it, sell it, change it. If you ship it, tell us and we'll feature it.</p>
        </div>
      )}
    </Drawer>
  )
}
