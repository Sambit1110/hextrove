import { MotionConfig } from 'motion/react'
import { Apps } from '@/components/Apps'
import { Commission } from '@/components/Commission'
import { Ideas } from '@/components/Ideas'
import { Chrome, Disciplines, Footer, Process, useSectionTitle } from '@/components/Story'
import { Students } from '@/components/Students'
import { useLinkedSection } from '@/components/useLinkedSection'

const ROOM = { href: '/team/', label: 'Start a team room' }
const SECTIONS = [
  { href: '#apps', label: 'Apps' }, { href: '#ideas', label: 'Ideas' }, { href: '#commission', label: 'Custom apps' }, { href: '#students', label: 'Student projects' },
]

/** Everything Hextrove does besides team rooms. */
export default function More() {
  const title = useSectionTitle()
  useLinkedSection()
  return (
    <MotionConfig reducedMotion="user">
      <Chrome section={title} links={SECTIONS} cta={ROOM} />
      <main>
        <div className="mx-auto max-w-6xl px-5 pb-16 pt-32 md:pb-24 md:pt-44">
          <h1 className="font-display text-[clamp(2.6rem,6vw,5rem)] leading-[1.02] text-soot">Our other work</h1>
          <p className="mt-5 max-w-xl text-[19px] leading-relaxed text-graphite">Free apps that work offline and keep your data on your computer, and custom projects where the code is yours.</p>
        </div>
        <Apps />
        <Disciplines />
        <Ideas />
        <Process />
        <Commission />
        <Students />
      </main>
      <Footer title={<>Hackathon<br />coming up?</>} cta={ROOM} links={[{ href: '/', label: 'Team rooms' }, ...SECTIONS, { href: '/privacy/', label: 'Privacy' }]} />
    </MotionConfig>
  )
}
