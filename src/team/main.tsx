import { moving } from '../lib/moved'
import { StrictMode } from 'react'
import { MotionConfig } from 'motion/react'
import { createRoot } from 'react-dom/client'
import '@fontsource/marcellus/latin-400.css'
import '@fontsource-variable/geist/wght.css'
import '../index.css'
import TeamApp from './TeamApp'
import { countVisit } from '../lib/visit'

// before the page starts, because opening a room changes the address
if (!moving) countVisit(location.hash.startsWith('#join=') ? 'invite' : 'team')

if (!moving) createRoot(document.getElementById('root')!).render(<StrictMode><MotionConfig reducedMotion="user"><TeamApp /></MotionConfig></StrictMode>)
