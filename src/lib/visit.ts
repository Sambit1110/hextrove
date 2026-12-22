import { BASE, ROOMS_OPEN } from './base'

/** Adds one to today's total for a page. Sends nothing about the person, and nothing at all if their browser asks for privacy. */
export function countVisit(page: 'home' | 'team' | 'invite' | 'hexdrop' | 'contact') {
  if (!ROOMS_OPEN || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl) return
  const from = new URLSearchParams(location.search).get('from') ?? undefined
  navigator.sendBeacon?.(`${BASE}/api/visit`, JSON.stringify({ page, from }))
}
