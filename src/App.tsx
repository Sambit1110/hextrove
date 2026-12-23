import { MotionConfig } from 'motion/react'
import { Chrome, Footer } from '@/components/Story'
import { useLinkedSection } from '@/components/useLinkedSection'
import { Hero } from '@/home/Hero'
import { Night } from '@/home/Night'
import { Relay } from '@/home/Relay'
import { Connect, Endings, Morning, OurApp, Trouble } from '@/home/Sections'
import { Questions, Safety } from '@/home/Trust'

const ROOM = { href: '/team/#new', label: 'Start a team room' }
const LINKS = [{ href: '#night', label: 'Example room' }, { href: '#agents', label: 'Agents' }, { href: '#connect', label: 'Getting started' }, { href: '#safety', label: 'Safety' }, { href: '#questions', label: 'Questions' }, { href: '/team/#join', label: 'Join a room' }]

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
        <Endings />
        <Safety />
        <Questions />
        <Morning />
        <OurApp />
      </main>
      <Footer />
    </MotionConfig>
  )
}
