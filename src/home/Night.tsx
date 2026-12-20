import { useMemo, useState } from 'react'
import { Board } from '@/team/Board'
import { MemoryPanel } from '@/team/Memory'
import { NightLine } from '@/team/NightLine'
import { OPENING, sampleRoom } from './sample'

/** The real room, filled with an invented team. Dragging the sky moves the whole night. */
export function Night() {
  const [now, setNow] = useState(OPENING)
  const room = useMemo(() => sampleRoom(now), [now])
  return (
    <section id="night" data-title="Example room" className="bg-soot px-5 py-24 text-bone md:py-32">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-x-16 gap-y-5 md:grid-cols-[1.2fr_1fr] md:items-end">
          <h2 className="font-display text-[clamp(2.4rem,5.4vw,4.6rem)] leading-[1.02]">Everyone can see the whole night</h2>
          <p className="max-w-md text-[17px] leading-relaxed text-bone/75">This is a team room with an example team in it. Drag the sky to move through their 24 hours and watch work get started, stuck and finished.</p>
        </div>
        <div className="mt-14"><NightLine room={room} now={now} onScrub={setNow} /></div>
        <div className="mt-12 grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
          <div className="lg:min-h-[47rem]">
            <p className="mb-5 max-w-xl font-display text-[1.5rem] leading-snug">{room.goal}</p>
            <Board room={room} you="" now={now} />
          </div>
          <MemoryPanel room={room} now={now} />
        </div>
      </div>
    </section>
  )
}
