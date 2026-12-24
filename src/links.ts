/** The links at the bottom of every page. The plain pages get theirs while the site is built (see vite.config.ts). */
export const FOOTER = [
  { name: 'Team rooms', links: [['/team/#new', 'Start a room'], ['/team/#join', 'Join a room'], ['/#night', 'Example room'], ['/#connect', 'Getting started']] },
  { name: 'Trust', links: [['/#safety', 'Who can see what'], ['/privacy/', 'Privacy'], ['/terms/', 'Terms'], ['https://github.com/Sambit1110/hextrove', 'Our code on GitHub']] },
  { name: 'Help', links: [['/#questions', 'Common questions'], ['/contact/', 'Contact us'], ['/about/#organisers', 'For organisers']] },
  { name: 'Hextrove', links: [['/about/', 'About'], ['/whats-new/', 'What’s new'], ['/more/', 'Hexdrop, our app']] },
] as const

export const FOOT = {
  nav: 'mx-auto grid max-w-[84rem] grid-cols-2 gap-x-8 gap-y-10 px-5 pb-12 pt-14 text-[15px] md:grid-cols-4 md:px-8',
  name: 'font-display text-[1.3rem] leading-tight text-bone',
  list: 'mt-3',
  link: 'inline-block py-1.5 text-bone/70 underline-offset-4 hover:text-bone hover:underline',
}

/** The same footer as components/Story.tsx, for pages without React. */
export const footerHtml = () => `<footer class="border-t border-bone/15 bg-soot text-bone"><nav aria-label="Footer" class="${FOOT.nav}">${FOOTER.map((g) =>
  `<div><h2 class="${FOOT.name}">${g.name}</h2><ul class="${FOOT.list}">${g.links.map(([href, label]) => `<li><a href="${href}" class="${FOOT.link}">${label}</a></li>`).join('')}</ul></div>`).join('')}</nav></footer>`
