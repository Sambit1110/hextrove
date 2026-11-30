import { MotionConfig } from 'motion/react'
import { Chrome, Disciplines, Footer, Hero, Loader, Manifesto, Process, useSectionTitle } from '@/components/Story'
import { Statement } from '@/components/Statement'
import { Apps } from '@/components/Apps'
import { Ideas } from '@/components/Ideas'
import { Commission } from '@/components/Commission'
import { Students } from '@/components/Students'

function Page() {
  const title = useSectionTitle()
  return (
    <div id="top">
      <a href="#apps" className="ui sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-12 focus:z-50 focus:bg-soot focus:px-4 focus:py-3 focus:text-bone">
        Skip to the apps
      </a>
      <Loader />
      <Chrome section={title} />
      <main>
        <Hero />
        <Statement />
        <Manifesto />
        <Disciplines />
        <Apps />
        <Ideas />
        <Process />
        <Commission />
        <Students />
      </main>
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Page />
    </MotionConfig>
  )
}
