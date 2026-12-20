import { useMemo, useState } from 'react'
import { Board } from '@/team/Board'
import { MemoryPanel } from '@/team/Memory'
import { Messages } from '@/team/Messages'
import { NightLine } from '@/team/NightLine'
import { OPENING, sampleRoom } from './sample'

/** The real room, filled with an invented team. Dragging the sky moves the whole night. */
export function Night() {
  const [now, setNow] = useState(OPENING)
  const room = useMemo(() => sampleRoom(now), [now])
  return (
    <section id="night" className="bg-soot px-5 py-24 text-bone md:px-8 md:py-32">
      <div className="mx-auto max-w-[84rem]">
        <div className="grid gap-x-16 gap-y-5 md:grid-cols-[1.2fr_1fr] md:items-end">
          <h2 className="font-display text-[clamp(2.4rem,5.4vw,4.8rem)] leading-[1] tracking-[-.01em]">See who’s doing what, all night</h2>
          <p className="max-w-md text-[17px] leading-relaxed text-bone/75">This is a real room with an example team in it. Drag the sky through their 24 hours and watch work get started, stuck and finished.</p>
        </div>
        <div className="mt-14 rounded-3xl bg-[#1b1a18] p-4 ring-1 ring-bone/10 sm:p-7 lg:p-9">
          <NightLine room={room} now={now} onScrub={setNow} />
          <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <div className="lg:min-h-[47rem]">
              <p className="mb-5 max-w-xl font-display text-[1.5rem] leading-snug">{room.goal}</p>
              <Board room={room} you="" now={now} />
            </div>
            <div className="space-y-10">
              <Messages room={room} now={now} />
              <MemoryPanel room={room} now={now} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
