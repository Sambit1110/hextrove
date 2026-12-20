import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/marcellus/latin-400.css'
import '@fontsource-variable/geist/wght.css'
import '../index.css'
import More from './More'

createRoot(document.getElementById('root')!).render(<StrictMode><More /></StrictMode>)
