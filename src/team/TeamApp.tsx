import { useEffect, useState } from 'react'
import { Mark } from '@/components/Mark'
import { ROOMS_OPEN } from '@/lib/base'
import { cn } from '@/lib/utils'
import { Enter } from './Enter'
import { RoomPage } from './RoomPage'
import { roomIdOf, saveRoom, savedRooms } from './api'

type Place = { at: 'room'; key: string } | { at: 'enter'; invite: string | null; joining?: boolean }

/**
 * The address decides what opens: #join=<invite>, #join to paste an invite, #key=<key> from your other device, #new,
 * #room=<id>, or the room you used last. Keys are saved and taken out of the address straight away,
 * so they don't end up in a screenshot or the browser's history.
 */
function readPlace(): Place {
  const [name, value = ''] = location.hash.slice(1).split('=')
  const rooms = savedRooms()
  const known = (id: string) => rooms.find((r) => roomIdOf(r.key) === id)?.key
  if (name === 'key' && value.startsWith('hx_')) {
    if (!rooms.some((r) => r.key === value)) saveRoom({ key: value, name: 'Team room' })
    return { at: 'room', key: value }
  }
  if (name === 'join' && value) {
    const key = known(roomIdOf(value))
    return key ? { at: 'room', key } : { at: 'enter', invite: value }
  }
  if (name === 'join') return { at: 'enter', invite: null, joining: true }
  if (name === 'new') return { at: 'enter', invite: null }
  const key = name === 'room' ? known(value) : rooms[0]?.key
  return key ? { at: 'room', key } : { at: 'enter', invite: null }
}

export default function TeamApp() {
  const [place, setPlace] = useState(readPlace)

  useEffect(() => {
    const on = () => setPlace(readPlace())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  useEffect(() => {
    if (place.at === 'room') history.replaceState(null, '', `#room=${roomIdOf(place.key)}`)
  }, [place])
  // a different screen starts at its top, not where the last one was left; switching between start and join stays put
  const screen = place.at === 'room' ? place.key : 'enter'
  useEffect(() => { window.scrollTo(0, 0) }, [screen])

  const enter = (joining: boolean) => {
    history.replaceState(null, '', joining ? '#join' : '#new')
    setPlace({ at: 'enter', invite: null, joining })
  }
  const start = () => enter(false)

  return (
    <div className="relative flex min-h-dvh flex-col bg-soot text-bone">
      <header className="relative z-10 mx-auto flex h-16 w-full max-w-[88rem] items-center justify-between gap-4 px-5 md:px-8">
        <a href="/" className="-ml-2 flex items-center gap-2 rounded-full p-2 text-[17px]"><Mark className="size-5" /> Hextrove</a>
        {place.at === 'room' && <button type="button" onClick={start} className="-mr-4 rounded-full px-4 py-2 text-[15px] text-bone/75 transition-colors hover:bg-bone/10 hover:text-bone">Other rooms</button>}
      </header>
      <main className="relative z-[1] flex-1">
        {!ROOMS_OPEN ? (
          <div className="mx-auto max-w-xl px-5 py-24">
            <h1 className="font-display text-4xl">Team rooms open soon</h1>
            <p className="mt-4 text-[17px] leading-relaxed text-bone/75">We’re still setting them up. You can see how a room works on the <a href="/#night" className="underline underline-offset-4">home page</a>.</p>
          </div>
        ) : place.at === 'room'
          ? <RoomPage key={place.key} myKey={place.key} onLeave={start} onNewKey={(key) => setPlace({ at: 'room', key })} />
          : <Enter key={place.invite ?? 'new'} invite={place.invite} joining={!!place.joining} onJoining={enter} rooms={place.invite ? [] : savedRooms()} onIn={(key) => setPlace({ at: 'room', key })} />}
      </main>
      <footer className={cn('relative z-10 mx-auto flex w-full max-w-[88rem] flex-wrap items-center gap-x-6 px-5 py-4 text-sm text-bone/70 md:px-8', place.at === 'room' && 'max-lg:pb-24')}>
        <a href="/privacy/#rooms" className="py-2 underline decoration-bone/30 underline-offset-4 hover:text-bone">What we store</a>
        <a href="/terms/" target="_blank" className="py-2 underline decoration-bone/30 underline-offset-4 hover:text-bone">Terms</a>
        <a href="/contact/" target="_blank" className="py-2 underline decoration-bone/30 underline-offset-4 hover:text-bone">Report a problem</a>
        <span className="py-2">Don’t put passwords or API keys in a room.</span>
      </footer>
    </div>
  )
}
