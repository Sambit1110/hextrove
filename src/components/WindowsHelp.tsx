import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ShieldCheck, X } from 'lucide-react'

const EVENT = 'hx-windows-download'

/** Call when a Windows download starts; the help card explains the one-time warning. */
export function announceWindowsDownload(app: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: app }))
}

/**
 * New apps that aren't code-signed yet trigger Windows SmartScreen once. Most people press
 * "Don't run" because they don't know the way past it, so show them exactly where to click.
 */
export function WindowsHelp() {
  const [app, setApp] = useState<string | null>(null)
  useEffect(() => {
    const on = (e: Event) => setApp((e as CustomEvent<string>).detail)
    window.addEventListener(EVENT, on)
    return () => window.removeEventListener(EVENT, on)
  }, [])
  useEffect(() => {
    if (!app) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setApp(null) }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [app])

  return (
    <AnimatePresence>
      {app && (
        <motion.div className="fixed inset-0 z-[70] overflow-y-auto bg-soot/55 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setApp(null)}>
          {/* scrolls when the card is taller than the screen (phones), centred otherwise */}
          <div className="flex min-h-full items-center justify-center p-4">
          <motion.div role="dialog" aria-modal="true" aria-labelledby="win-help-title"
            initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[720px] overflow-hidden rounded-[20px] bg-paper text-graphite shadow-2xl">
            <button type="button" onClick={() => setApp(null)} aria-label="Close" className="absolute right-4 top-4 grid size-9 place-items-center rounded-full text-ash hover:text-graphite">
              <X className="size-4" />
            </button>
            <div className="px-7 pb-2 pt-7 md:px-9 md:pt-9">
              <p className="ui text-ash">Your download has started</p>
              <h2 id="win-help-title" className="serif-giant mt-2 text-[clamp(1.8rem,3.4vw,2.6rem)] leading-tight">Opening {app} on Windows</h2>
              <p className="mt-3 max-w-[34rem] text-[15px] leading-relaxed text-[#5f5d58]">
                The first time you open it, Windows shows a blue “Windows protected your PC” box. It does this for every new app
                that isn’t verified with Microsoft yet. Two clicks get you past it:
              </p>
            </div>
            <div className="grid gap-4 px-7 py-6 md:grid-cols-2 md:px-9">
              <Step n={1} text={<>Click <b>More info</b></>}><Smartscreen step={1} /></Step>
              <Step n={2} text={<>Then click <b>Run anyway</b></>}><Smartscreen step={2} app={app} /></Step>
            </div>
            <div className="flex flex-col gap-4 border-t border-line px-7 py-5 md:flex-row md:items-center md:justify-between md:px-9">
              <p className="flex items-start gap-2 text-[13.5px] leading-relaxed text-[#5f5d58]">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#2f7d5b]" aria-hidden />
                <span>Hextrove apps are free, work offline and are open source: anyone can read the code on GitHub. You only see this once.</span>
              </p>
              <button type="button" onClick={() => setApp(null)} className="ui h-11 shrink-0 rounded-full bg-soot px-7 text-bone hover:bg-graphite">Got it</button>
            </div>
          </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Step({ n, text, children }: { n: number; text: React.ReactNode; children: React.ReactNode }) {
  return (
    <figure className="flex flex-col gap-3">
      {children}
      <figcaption className="flex items-center gap-2.5 text-[15px]">
        <span className="grid size-6 place-items-center rounded-full bg-soot text-[12px] text-bone">{n}</span>
        {text}
      </figcaption>
    </figure>
  )
}

/** A simple drawing of the Windows warning, with the thing to click highlighted. */
function Smartscreen({ step, app }: { step: 1 | 2; app?: string }) {
  return (
    <svg viewBox="0 0 300 190" className="w-full rounded-xl shadow-[0_10px_30px_-12px_rgba(0,0,0,.35)]" role="img"
      aria-label={step === 1 ? 'The blue Windows box with the More info link highlighted' : 'The blue Windows box with the Run anyway button highlighted'}>
      <rect width="300" height="190" rx="10" fill="#0064c1" />
      <text x="18" y="34" fill="#fff" style={{ font: '400 17px "Segoe UI", system-ui, sans-serif' }}>Windows protected your PC</text>
      <rect x="18" y="48" width="230" height="5" rx="2.5" fill="#fff" opacity=".55" />
      <rect x="18" y="58" width="190" height="5" rx="2.5" fill="#fff" opacity=".55" />
      {step === 1 ? (
        <>
          <text x="18" y="84" fill="#fff" textDecoration="underline" style={{ font: '600 12px "Segoe UI", system-ui, sans-serif' }}>More info</text>
          <rect x="11" y="70" width="70" height="22" rx="6" fill="none" stroke="#ffd166" strokeWidth="3" />
          <path d="M 96 120 Q 80 100 76 94" fill="none" stroke="#ffd166" strokeWidth="3" strokeLinecap="round" />
          <path d="M 70 98 L 76 93 L 82 99" fill="none" stroke="#ffd166" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="210" y="150" width="74" height="24" fill="#fff" />
          <text x="247" y="166" textAnchor="middle" fill="#000" style={{ font: '600 11px "Segoe UI", system-ui, sans-serif' }}>Don’t run</text>
        </>
      ) : (
        <>
          <text x="18" y="84" fill="#fff" opacity=".85" style={{ font: '400 10.5px "Segoe UI", system-ui, sans-serif' }}>App: {app ?? 'Hextrove app'}</text>
          <text x="18" y="100" fill="#fff" opacity=".85" style={{ font: '400 10.5px "Segoe UI", system-ui, sans-serif' }}>Publisher: Unknown publisher</text>
          <rect x="128" y="150" width="74" height="24" fill="#0064c1" stroke="#fff" />
          <text x="165" y="166" textAnchor="middle" fill="#fff" style={{ font: '600 11px "Segoe UI", system-ui, sans-serif' }}>Run anyway</text>
          <rect x="122" y="144" width="86" height="36" rx="6" fill="none" stroke="#ffd166" strokeWidth="3" />
          <rect x="210" y="150" width="74" height="24" fill="#fff" />
          <text x="247" y="166" textAnchor="middle" fill="#000" style={{ font: '600 11px "Segoe UI", system-ui, sans-serif' }}>Don’t run</text>
        </>
      )}
    </svg>
  )
}
