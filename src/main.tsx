import { moving } from './lib/moved'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/marcellus/latin-400.css'
import '@fontsource-variable/geist/wght.css'
import './index.css'
import App from './App.tsx'
import { countVisit } from './lib/visit'

if (!moving) createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (!moving) countVisit('home')
