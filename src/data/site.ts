export type Glyph = 'browser' | 'phone' | 'network' | 'plug' | 'server' | 'pen'

/** What Hextrove makes, shown with the animated line drawings. */
export const MAKES: { name: string; glyph: Glyph; note: string }[] = [
  { name: 'Mobile', glyph: 'phone', note: 'iPhone and Android apps' },
  { name: 'Desktop', glyph: 'browser', note: 'Mac, Windows and Linux' },
  { name: 'Intelligent', glyph: 'network', note: 'AI that does real work' },
  { name: 'Crafted', glyph: 'pen', note: 'Designed down to the pixel' },
]

export const INDEX: { label: string; href: string; items: string[] }[] = [
  { label: 'Apps', href: '#apps', items: ['Hexnote', 'Hexflow', 'Hexdrop'] },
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
  screen: 'notes' | 'focus' | 'drop'
  /** Shows a Beta tag and the one-time first-launch help for unsigned builds. */
  beta?: boolean
}

const HEXFLOW_RELEASE = 'https://github.com/Sambit1110/hexflow/releases/latest/download'
const HEXNOTE_RELEASE = 'https://github.com/Sambit1110/hexnote/releases/latest/download'
const HEXDROP_RELEASE = 'https://github.com/Sambit1110/hexdrop/releases/latest/download'
/** Hexdrop is on the Microsoft Store, so Windows installs it from there: no SmartScreen warning. */
const HEXDROP_STORE = 'https://apps.microsoft.com/detail/9NHS0G8HGT2L'

/** Store links open the store page instead of downloading a file. */
export const isStoreLink = (href?: string) => !!href && /^https:\/\/apps\.(microsoft|apple)\.com\//.test(href)

/**
 * Placeholder apps: replace names, copy and download links with your real products.
 */
export const PRODUCTS: Product[] = [
  {
    id: 'hexnote', name: 'Hexnote', screen: 'notes', accent: '#e8b04a',
    line: 'Notes that link themselves',
    detail: 'Write anything and Hexnote links your notes by itself. New: drop in a textbook chapter (a PDF or photos of the pages) and get revision notes with page links and flashcards, then revise a few cards each day. Free, offline, and your notes stay on your computer.',
    links: {
      mac: `${HEXNOTE_RELEASE}/Hexnote-mac.dmg`,
      windows: `${HEXNOTE_RELEASE}/Hexnote-windows-setup.exe`,
      linux: `${HEXNOTE_RELEASE}/Hexnote-linux.AppImage`,
      ios: '', android: '', web: '',
    },
    beta: true,
  },
  {
    id: 'hexflow', name: 'Hexflow', screen: 'focus', accent: '#4fb6a6',
    line: 'Know where your day went',
    detail: 'See which apps and websites took your time, get nudged back from distractions during focus blocks, and track study hours by subject. Free, offline, and nothing is ever uploaded.',
    links: {
      mac: `${HEXFLOW_RELEASE}/Hexflow-mac.dmg`,
      windows: `${HEXFLOW_RELEASE}/Hexflow-windows-setup.exe`,
      linux: `${HEXFLOW_RELEASE}/Hexflow-linux.AppImage`,
      ios: '', android: '',
    },
    beta: true,
  },
  {
    id: 'hexdrop', name: 'Hexdrop', screen: 'drop', accent: '#7f8cf0',
    line: 'Drop a file, do anything with it',
    detail: 'A guided exam form pack (photo, signature, thumb and documents at the right size, with a white background and your name and date), phone photos to clean scanned PDFs, passport photo print sheets, and every PDF, photo and video tool, one right-click away. Free, offline, and your files never leave your computer.',
    links: {
      mac: `${HEXDROP_RELEASE}/Hexdrop-mac.dmg`,
      windows: HEXDROP_STORE,
      linux: `${HEXDROP_RELEASE}/Hexdrop-linux.AppImage`,
    },
    beta: true,
  },
]

/* ---------- commissions: "Made to order" ---------- */

/**
 * Public Web3Forms access key. Requests from the Commission form are emailed to the
 * address this key was created for. The key is meant to be public (it can only send to you).
 */
export const COMMISSION_FORM_KEY = '8f933c13-20f3-42f9-ba41-a6b523daeae3'

export type TierId = 'tool' | 'desktop' | 'everywhere'

export const TIERS: { id: TierId; name: string; from: number; text: string; examples: string }[] = [
  {
    id: 'tool', name: 'Small tool', from: 1499,
    text: 'One job, done well. A focused desktop utility your team opens every day.',
    examples: 'A file renamer, an invoice generator, a stock checker',
  },
  {
    id: 'desktop', name: 'Desktop app', from: 2599,
    text: 'A complete app for Mac, Windows and Linux, built the way we build Hexflow.',
    examples: 'A coaching centre’s fee tracker, a booking manager, an offline CRM',
  },
  {
    id: 'everywhere', name: 'App + mobile', from: 3999,
    text: 'Desktop plus iPhone and Android, with your data in sync across them.',
    examples: 'A client portal, a team planner, a membership app',
  },
]

export const PROMISES: { title: string; text: string }[] = [
  { title: 'Built with our AI', text: 'Our AI does the heavy lifting and a person checks every line. That’s why it costs a fraction of an agency.' },
  { title: 'Pay after you try it', text: 'A fixed price, agreed before we start. Pay 30% up front, and the rest once you’ve tried the app and it does what we agreed.' },
  { title: 'The code is yours', text: 'You own the source and the app. No lock-in, no licence fees.' },
  { title: '30 days of fixes', text: 'Anything that breaks after delivery, we fix at no cost.' },
]

/* ---------- students: portfolio projects ---------- */

export type StudentTierId = 'mini' | 'full'

export const STUDENT_TIERS: { id: StudentTierId; name: string; price: number; text: string; examples: string }[] = [
  {
    id: 'mini', name: 'Mini project', price: 999,
    text: 'One focused app or tool with a clean repo and README. A strong first piece for your GitHub.',
    examples: 'A weather dashboard, a budget tracker, a quiz app',
  },
  {
    id: 'full', name: 'Full project', price: 1999,
    text: 'A complete app with frontend, backend and database, deployed live, with a repo ready to show recruiters.',
    examples: 'An event booking site, a chat app, a job board',
  },
]

export const STUDENT_INCLUDED: { title: string; text: string }[] = [
  { title: 'A repo in your name', text: 'Clean commits on your GitHub, organised the way recruiters expect.' },
  { title: 'A proper README', text: 'What it does, screenshots, and how to run it.' },
  { title: 'The code is yours', text: 'Change it, extend it, put it in your portfolio.' },
  { title: 'A walkthrough call', text: '30 minutes going through the code together, so you can explain every part in an interview or a demo.' },
]
