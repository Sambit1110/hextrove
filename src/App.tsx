import { MotionConfig } from 'motion/react'
import { Chrome, Footer, Hero, Loader, useSectionTitle } from '@/components/Story'
import { useLinkedSection } from '@/components/useLinkedSection'
import { Night } from '@/home/Night'
import { Agents, Also, Status, Trouble } from '@/home/Sections'

const ROOM = { href: '/team/', label: 'Start a team room' }
const LINKS = [{ href: '#night', label: 'One night' }, { href: '#agents', label: 'How it works' }, { href: '/more/', label: 'Other work' }]

export default function App() {
  const title = useSectionTitle()
  useLinkedSection()
  return (
    <MotionConfig reducedMotion="user">
      <a href="#night" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-12 focus:z-50 focus:bg-soot focus:px-4 focus:py-3 focus:text-bone">Skip to how a room looks</a>
      <Loader />
      <Chrome section={title} links={LINKS} cta={ROOM} />
      <main>
        <Hero />
        <Night />
        <Trouble />
        <Agents />
        <Status />
        <Also />
      </main>
      <Footer title={<>Hackathon<br />coming up?</>} cta={ROOM} links={[
        { href: '/more/#apps', label: 'Apps' }, { href: '/more/#commission', label: 'Custom apps' }, { href: '/more/#students', label: 'Student projects' },
        { href: '/more/#ideas', label: 'Ideas board' }, { href: '/privacy/', label: 'Privacy' },
      ]} />
    </MotionConfig>
  )
}
