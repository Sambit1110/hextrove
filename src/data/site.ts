export type Glyph = 'browser' | 'phone' | 'network' | 'plug' | 'server' | 'pen'

/** What Hextrove makes, shown with the animated line drawings. */
export const MAKES: { name: string; glyph: Glyph; note: string }[] = [
  { name: 'Mobile', glyph: 'phone', note: 'iPhone and Android apps' },
  { name: 'Desktop', glyph: 'browser', note: 'Mac, Windows and Linux' },
  { name: 'Intelligent', glyph: 'network', note: 'AI that does real work' },
  { name: 'Crafted', glyph: 'pen', note: 'Designed down to the pixel' },
]

export const INDEX: { label: string; href: string; items: string[] }[] = [
  { label: 'Apps', href: '#apps', items: ['Hexnote', 'Hexflow', 'Hexvault'] },
  { label: 'Ideas', href: '#ideas', items: ['Top ideas', 'Suggest one', 'Building now'] },
  { label: 'Download', href: '#apps', items: ['iPhone & Android', 'Mac & Windows', 'Web'] },
]

export const PROCESS: { name: string; time: string; text: string }[] = [
  { name: 'You suggest', time: 'Any time', text: 'Drop an idea in the board. One sentence is enough to start.' },
  { name: 'Everyone votes', time: 'Ongoing', text: 'The ideas people want most rise to the top, in the open.' },
  { name: 'We build', time: 'In public', text: 'We pick from the top, share progress and invite early testers.' },
  { name: 'You download', time: 'Free to try', text: 'It ships to your phone and desktop, and we keep improving it.' },
]

export type PlatformId = 'ios' | 'android' | 'mac' | 'windows' | 'linux' | 'web'
export const PLATFORM_LABEL: Record<PlatformId, string> = {
  ios: 'App Store', android: 'Google Play', mac: 'macOS', windows: 'Windows', linux: 'Linux', web: 'Open in browser',
}

export interface Product {
  id: string
  name: string
  line: string
  detail: string
  accent: string
  /** Leave a link empty ('') to show "Coming soon" for that platform. */
  links: Partial<Record<PlatformId, string>>
  screen: 'notes' | 'focus' | 'vault'
  /** Shows a Beta tag and the one-time first-launch help for unsigned builds. */
  beta?: boolean
}

const HEXFLOW_RELEASE = 'https://github.com/Sambit1110/hexflow/releases/latest/download'

/**
 * Placeholder apps: replace names, copy and download links with your real products.
 */
export const PRODUCTS: Product[] = [
  {
    id: 'hexnote', name: 'Hexnote', screen: 'notes', accent: '#e8b04a',
    line: 'Notes that link themselves',
    detail: 'Write anything. Hexnote spots the connections between your notes and builds a map of what you know.',
    links: { ios: '', android: '', mac: '', windows: '', web: '' },
  },
  {
    id: 'hexflow', name: 'Hexflow', screen: 'focus', accent: '#4fb6a6',
    line: 'Focus timer and daily planner',
    detail: 'Plan the day in two minutes, then work in calm, timed blocks. Free, works offline, and your data never leaves your computer.',
    links: {
      mac: `${HEXFLOW_RELEASE}/Hexflow-mac.dmg`,
      windows: `${HEXFLOW_RELEASE}/Hexflow-windows-setup.exe`,
      linux: `${HEXFLOW_RELEASE}/Hexflow-linux.AppImage`,
      ios: '', android: '',
    },
    beta: true,
  },
  {
    id: 'hexvault', name: 'Hexvault', screen: 'vault', accent: '#7f8cf0',
    line: 'Private files, everywhere',
    detail: 'End-to-end encrypted storage for documents and photos, synced across every device you own.',
    links: { ios: '', android: '', mac: '', windows: '', linux: '', web: '' },
  },
]
