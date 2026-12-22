/** Where the rooms live. In development Vite passes these paths on to the local Worker. */
export const BASE: string = (import.meta.env.VITE_TEAM_API ?? '').replace(/\/$/, '')
/** False on a site that was published without the rooms behind it. */
export const ROOMS_OPEN = !!BASE || import.meta.env.DEV
