/** A drawing of the app: a file in the drop area, and what it suggests. */
export function HexdropWindow() {
  return (
    <svg viewBox="0 0 640 420" className="w-full" aria-hidden>
      <rect x=".5" y=".5" width="639" height="419" rx="16" fill="#22211f" stroke="#ecebe7" strokeOpacity=".16" />
      {[24, 42, 60].map((x) => <circle key={x} cx={x} cy="24" r="5" fill="#ecebe7" opacity=".22" />)}
      <rect x="32" y="64" width="268" height="324" rx="14" fill="none" stroke="#ecebe7" strokeOpacity=".4" strokeWidth="2" strokeDasharray="8 7" />
      <path d="M124 150h58l26 26v84h-84z" fill="#ecebe7" />
      <path d="M182 150v26h26" fill="#c9c7c1" />
      <path d="M140 196h52M140 212h52M140 228h34" stroke="#6b6964" strokeWidth="4" strokeLinecap="round" />
      <text x="166" y="304" textAnchor="middle" fill="#ecebe7" fontSize="17">marksheet.jpg</text>
      {['Make a clean PDF', 'Fit it for an exam form', 'Make it smaller', 'Hide private details'].map((t, i) => (
        <g key={t}>
          <rect x="324" y={64 + i * 84} width="284" height="72" rx="12" fill={i ? '#2e2d2a' : '#7f8cf0'} />
          <text x="348" y={106 + i * 84} fill={i ? '#ecebe7' : '#151413'} fontSize="18">{t}</text>
        </g>
      ))}
    </svg>
  )
}
