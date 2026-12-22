import { moving } from '../lib/moved'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/marcellus/latin-400.css'
import '@fontsource-variable/geist/wght.css'
import '../index.css'
import More from './More'
import { countVisit } from '../lib/visit'

if (!moving) createRoot(document.getElementById('root')!).render(<StrictMode><More /></StrictMode>)

if (!moving) countVisit('hexdrop')
