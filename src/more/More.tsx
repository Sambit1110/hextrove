import { MotionConfig } from 'motion/react'
import { Apps } from '@/components/Apps'
import { Commission } from '@/components/Commission'
import { Chrome, Disciplines, Footer, Process } from '@/components/Story'
import { Students } from '@/components/Students'
import { useLinkedSection } from '@/components/useLinkedSection'

const ROOM = { href: '/team/', label: 'Start a team room' }
const SECTIONS = [
  { href: '#apps', label: 'Apps' }, { href: '#commission', label: 'Custom apps' }, { href: '#students', label: 'Student projects' },
]

/** Everything Hextrove does besides team rooms. */
export default function More() {
  useLinkedSection()
  return (
    <MotionConfig reducedMotion="user">
      <Chrome links={SECTIONS} cta={ROOM} />
      <main>
        <div className="bg-soot px-5 pb-16 pt-36 text-bone md:px-8 md:pb-24 md:pt-52">
          <h1 className="font-display text-[clamp(3rem,9vw,8.4rem)] leading-[.94] tracking-[-.015em]">Our other work</h1>
          <p className="mt-7 max-w-xl text-[19px] leading-relaxed text-bone/80">Free apps that work offline and keep your data on your computer, and custom projects where the code is yours.</p>
        </div>
        <Apps />
        <Disciplines />
        <Process />
        <Commission />
        <Students />
      </main>
      <Footer title="Hackathon coming up?" cta={ROOM} links={[{ href: '/', label: 'Team rooms' }, ...SECTIONS, { href: '/privacy/', label: 'Privacy' }]} />
    </MotionConfig>
  )
}
