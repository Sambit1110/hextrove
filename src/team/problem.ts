import { createContext } from 'react'

/** What went wrong with the last change. An open dialog covers the page, so it shows this itself. */
export const Problem = createContext<string | null>(null)
