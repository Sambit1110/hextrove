import { MotionConfig } from 'motion/react'
import { Apple } from 'lucide-react'
import { Chrome, Footer } from '@/components/Story'

const ROOM = { href: '/team/', label: 'Start a team room' }
const RELEASE = 'https://github.com/Sambit1110/hexdrop/releases/latest/download'
/** Windows installs from the Microsoft Store, so there is no SmartScreen warning. */
const STORE = 'https://apps.microsoft.com/detail/9NHS0G8HGT2L'

const DOES = [
  { name: 'Exam form packs', text: 'Photo, signature, thumb and documents at the right size, with a white background and your name and date.' },
  { name: 'Clean scans', text: 'Phone photos of pages become straight, readable PDFs.' },
  { name: 'Passport photos', text: 'A sheet of photos, ready to print.' },
  { name: 'Everyday files', text: 'PDF, photo and video tools, one right-click away.' },
]

const button = 'inline-flex min-h-13 items-center gap-3 rounded-full px-6 text-[17px] transition-[background-color,border-color,transform] duration-200 active:scale-[.97]'
const solid = 'bg-bone text-soot hover:bg-white'
const outline = 'border border-bone/35 hover:border-bone'

/** Hextrove's one app. It lives apart from team rooms, the main service. */
export default function More() {
  const windows = /Win/i.test(navigator.userAgent)
  const downloads = [
    <a key="mac" href={`${RELEASE}/Hexdrop-mac.dmg`} className={`${button} ${windows ? outline : solid}`}><Apple className="size-5" aria-hidden /> Download for Mac</a>,
    <a key="windows" href={STORE} target="_blank" rel="noopener" className={`${button} ${windows ? solid : outline}`}><WindowsIcon /> Get it from Microsoft Store</a>,
  ]
  return (
    <MotionConfig reducedMotion="user">
      <Chrome links={[{ href: '/', label: 'Team rooms' }]} cta={ROOM} />
      <main id="apps" className="bg-soot text-bone">
        <div className="mx-auto grid max-w-[84rem] items-center gap-x-16 gap-y-14 px-5 pb-20 pt-32 md:px-8 lg:min-h-[100svh] lg:grid-cols-[1fr_1.05fr] lg:pb-16 lg:pt-24">
          <div>
            <h1 className="font-display text-[clamp(3rem,7.4vw,6.8rem)] leading-[.94] tracking-[-.015em]">Hexdrop</h1>
            <p className="mt-6 max-w-[30rem] text-[19px] leading-relaxed text-bone/85">Drop in a file and it suggests what to do with it. Free, works offline, and your files never leave your computer.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {windows ? downloads.reverse() : downloads}
            </div>
            <p className="mt-5 text-[15px] text-bone/70">
              Beta. Also for <a href={`${RELEASE}/Hexdrop-linux.AppImage`} className="underline decoration-bone/30 underline-offset-4 hover:text-bone">Linux</a>.
            </p>
            <details className="mt-3 max-w-md text-[15px] leading-relaxed text-bone/70">
              <summary className="w-fit cursor-pointer py-1 hover:text-bone">First time opening it on a Mac?</summary>
              <p className="mt-1">If it says Apple could not verify it, open System Settings, then Privacy &amp; Security, and press Open Anyway. You only do this once.</p>
            </details>
          </div>
          <Window />
        </div>
        <dl className="mx-auto grid max-w-[84rem] gap-x-10 gap-y-8 px-5 pb-24 sm:grid-cols-2 md:px-8 lg:grid-cols-4">
          {DOES.map((d) => (
            <div key={d.name} className="border-t border-bone/20 pt-5">
              <dt className="font-display text-[1.5rem] leading-tight">{d.name}</dt>
              <dd className="mt-2 leading-relaxed text-bone/75">{d.text}</dd>
            </div>
          ))}
        </dl>
      </main>
      <Footer links={[{ href: '/', label: 'Team rooms' }, { href: 'https://github.com/Sambit1110/hexdrop', label: 'Hexdrop on GitHub' }, { href: '/privacy/', label: 'Privacy' }]} />
    </MotionConfig>
  )
}

function WindowsIcon() {
  return <svg viewBox="0 0 16 16" className="size-[18px]" aria-hidden fill="currentColor"><path d="M1 1h6.5v6.5H1zM8.5 1H15v6.5H8.5zM1 8.5h6.5V15H1zM8.5 8.5H15V15H8.5z" /></svg>
}

/** A drawing of the app: a file in the drop area, and what it suggests. */
function Window() {
  return (
    <svg viewBox="0 0 640 420" className="w-full" aria-hidden>
      <rect x=".5" y=".5" width="639" height="419" rx="16" fill="#22211f" stroke="#ecebe7" strokeOpacity=".16" />
      {[24, 42, 60].map((x) => <circle key={x} cx={x} cy="24" r="5" fill="#ecebe7" opacity=".22" />)}
      <rect x="32" y="64" width="268" height="324" rx="14" fill="none" stroke="#ecebe7" strokeOpacity=".4" strokeWidth="2" strokeDasharray="8 7" />
      <path d="M124 150h58l26 26v84h-84z" fill="#ecebe7" />
      <path d="M182 150v26h26" fill="#c9c7c1" />
      <path d="M140 196h52M140 212h52M140 228h34" stroke="#6b6964" strokeWidth="4" strokeLinecap="round" />
      <text x="166" y="304" textAnchor="middle" fill="#ecebe7" fontSize="17">marksheet.jpg</text>
      {['Make a clean PDF', 'Fit it for an exam form', 'Make it smaller', 'Hide private details'].map((t, i) => (
        <g key={t}>
          <rect x="324" y={64 + i * 84} width="284" height="72" rx="12" fill={i ? '#2e2d2a' : '#7f8cf0'} />
          <text x="348" y={106 + i * 84} fill={i ? '#ecebe7' : '#151413'} fontSize="18">{t}</text>
        </g>
      ))}
    </svg>
  )
}
