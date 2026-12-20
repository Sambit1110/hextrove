/** Hextrove mark: an outlined hexagon holding a solid one, the "trove" inside the "hex". */
export function Mark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M16 2.5 L27.7 9.25 V22.75 L16 29.5 L4.3 22.75 V9.25 Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M16 10.5 L20.8 13.25 V18.75 L16 21.5 L11.2 18.75 V13.25 Z" fill="currentColor" />
    </svg>
  )
}
