import { moving } from './lib/moved'
import '@fontsource/marcellus/latin-400.css'
import '@fontsource-variable/geist/wght.css'
import './index.css'
import { BASE } from './lib/base'
import { countVisit } from './lib/visit'

const form = document.querySelector('form')!
const button = form.querySelector('button')!
const status = document.querySelector<HTMLElement>('#status')!

form.addEventListener('submit', async (e) => {
  e.preventDefault()
  const { text, replyTo } = Object.fromEntries(new FormData(form)) as Record<string, string>
  button.disabled = true
  button.textContent = 'Sending'
  status.textContent = ''
  try {
    const res = await fetch(`${BASE}/api/feedback`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, replyTo }) })
    const data = await res.json() as { sent?: true; error?: string }
    if (!data.sent) throw new Error(data.error)
    form.reset()
    status.textContent = 'Sent. Thank you.'
  } catch (err) {
    // fetch fails with a TypeError when there's no connection
    const why = err instanceof Error && !(err instanceof TypeError) && err.message
    status.textContent = why || 'It didn’t send. Check your internet connection and try again. Your message is still here.'
  }
  button.disabled = false
  button.textContent = 'Send'
})

if (!moving) countVisit('contact')
