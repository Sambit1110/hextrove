/** Random ids and keys. 32 characters that are hard to misread, so each one carries 5 bits. */
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'

export function random(length: number): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => ALPHABET[b & 31]).join('')
}

const KEY = /^hx_([a-z2-9]{12})_([a-z2-9]{32})$/
const INVITE = /^([a-z2-9]{12})-([a-z2-9]{20})$/

export const newRoomId = () => random(12)
export const newSecret = () => random(32)
export const newInvite = () => random(20)
export const makeKey = (roomId: string, secret: string) => `hx_${roomId}_${secret}`
export const makeInvite = (roomId: string, secret: string) => `${roomId}-${secret}`

const split = (re: RegExp) => (s: string | null | undefined) => {
  const m = re.exec((s ?? '').trim())
  return m ? { roomId: m[1], secret: m[2] } : null
}
export const readKey = split(KEY)
export const readInvite = split(INVITE)

/** Only this hash of a personal key is stored. The key is 160 random bits, so a plain hash is enough. */
export async function hash(secret: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('')
}
