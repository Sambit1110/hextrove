/** Finds the invite in whatever was pasted: the link, the link inside a chat message, or the code on its own. */
export function findInvite(pasted: string): { invite: string } | { problem: string } {
  // some apps encode the # and = when they share a link
  const text = pasted.toLowerCase().replace(/%23/g, '#').replace(/%3d/g, '=')
  const invite = /(?:^|[^a-z0-9_-])([a-z2-9]{12}-[a-z2-9]{20})(?![a-z0-9_-])/.exec(text)?.[1]
  if (invite) return { invite }
  if (/hx_[a-z2-9]{12}_/.test(text)) return { problem: 'That’s someone’s personal link, not an invite. Ask them to press “Copy invite link” in the room and send you that one.' }
  return { problem: 'That doesn’t look like a full invite link. Ask your team to send it again, and paste all of it.' }
}
