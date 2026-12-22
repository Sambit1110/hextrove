import { MotionConfig } from 'motion/react'
import { Chrome, Footer } from '@/components/Story'
import { useLinkedSection } from '@/components/useLinkedSection'
import { Hero } from '@/home/Hero'
import { Night } from '@/home/Night'
import { Relay } from '@/home/Relay'
import { Connect, Morning, OurApp, Status, Trouble } from '@/home/Sections'

const ROOM = { href: '/team/', label: 'Start a team room' }
const LINKS = [{ href: '#night', label: 'Example room' }, { href: '#agents', label: 'Agents' }, { href: '#connect', label: 'Getting started' }, { href: '#apps', label: 'Our app' }, { href: '/team/#join', label: 'Join a room' }]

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
        <OurApp />
      </main>
      <Footer links={[{ href: '/more/', label: 'Hexdrop' }, { href: '/contact/', label: 'Contact' }, { href: '/privacy/', label: 'Privacy' }]} />
    </MotionConfig>
  )
}
