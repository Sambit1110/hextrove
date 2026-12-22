/**
 * Hextrove used to live at hextrove.pages.dev. Browsers keep saved rooms per address, so anyone who arrives there is
 * sent on with their rooms in the part of the address after #, which never reaches a server.
 * Import this before anything that reads the address.
 */
import { readKey } from '../../worker/src/keys'

const HOME = 'https://hextrove.com'
const OLD = ['hextrove.pages.dev', 'www.hextrove.com']
const STORE = 'hx-rooms'
const CARRY = '#rooms='

interface Saved { key: string; name: string; event?: string; endsAt?: number }

/** Only what a saved room should look like, because this can come from a link. */
export function readSaved(text: string | null): Saved[] {
  try {
    const xs: unknown = JSON.parse(text ?? '[]')
    if (!Array.isArray(xs)) return []
    return xs.filter((x) => typeof x?.key === 'string' && !!readKey(x.key) && typeof x.name === 'string').slice(0, 12).map((x) => ({
      key: x.key, name: x.name.slice(0, 80),
      ...(typeof x.event === 'string' && { event: x.event.slice(0, 120) }),
      ...(typeof x.endsAt === 'number' && { endsAt: x.endsAt }),
    }))
  } catch { return [] }
}

const load = () => { try { return readSaved(localStorage.getItem(STORE)) } catch { return [] } }

/** Where someone at an old address should go, or null if they're already in the right place. */
export function newAddress(at: Pick<Location, 'hostname' | 'pathname' | 'search' | 'hash'>, rooms: Saved[]): string | null {
  if (!OLD.includes(at.hostname)) return null
  const hash = rooms.length ? `${CARRY}${encodeURIComponent(JSON.stringify(rooms))}${at.hash}` : at.hash
  return `${HOME}${at.pathname}${at.search}${hash}`
}

/** Splits an arriving address into the rooms it carries and what it originally pointed to. */
export function unpack(hash: string): { rooms: Saved[]; hash: string } | null {
  if (!hash.startsWith(CARRY)) return null
  const [packed, ...rest] = hash.slice(CARRY.length).split('#')
  let text = ''
  try { text = decodeURIComponent(packed) } catch { /* cut short: keep going without the rooms */ }
  return { rooms: readSaved(text), hash: rest.length ? `#${rest.join('#')}` : '' }
}

const to = newAddress(location, load())
/** True while the browser is on its way to the new address, so nothing should start here. */
export const moving = to !== null
if (to) location.replace(to)

const carried = unpack(location.hash)
if (carried) {
  // rooms already saved here come first, so a link can't change which one opens
  const here = load()
  const all = [...here, ...carried.rooms.filter((r) => !here.some((h) => h.key === r.key))].slice(0, 12)
  try { localStorage.setItem(STORE, JSON.stringify(all)) } catch { /* private window */ }
  history.replaceState(null, '', location.pathname + location.search + carried.hash)
}
