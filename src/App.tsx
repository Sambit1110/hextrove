import { MotionConfig } from 'motion/react'
import { Chrome, Footer } from '@/components/Story'
import { useLinkedSection } from '@/components/useLinkedSection'
import { Hero } from '@/home/Hero'
import { Night } from '@/home/Night'
import { Relay } from '@/home/Relay'
import { Connect, Morning, Status, Trouble } from '@/home/Sections'

const ROOM = { href: '/team/', label: 'Start a team room' }
const LINKS = [{ href: '#night', label: 'Example room' }, { href: '#agents', label: 'Agents' }, { href: '#connect', label: 'Getting started' }, { href: '/more/', label: 'Other work' }]

export default function App() {
  useLinkedSection()
  return (
    <MotionConfig reducedMotion="user">
      <a href="#night" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-bone focus:px-5 focus:py-3 focus:text-soot">Skip to the example room</a>
      <Chrome links={LINKS} cta={ROOM} />
      <main>
        <Hero />
        <Night />
        <Relay />
        <Trouble />
        <Connect />
        <Status />
        <Morning />
      </main>
      <Footer links={[
        { href: '/more/#apps', label: 'Apps' }, { href: '/more/#commission', label: 'Custom apps' }, { href: '/more/#students', label: 'Student projects' },
        { href: '/privacy/', label: 'Privacy' },
      ]} />
    </MotionConfig>
  )
}
