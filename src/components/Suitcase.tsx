// Flat suitcase drawing: bold near-black outline, coral and white fill. A check mark badge shows when everything is packed.
export function Suitcase({ className = 'h-12 w-14', done = false }: { className?: string; done?: boolean }) {
  return (
    <svg viewBox="0 0 64 56" className={`shrink-0 ${className}`} aria-hidden="true">
      <path
        d="M24 12V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5"
        fill="none"
        stroke="#111111"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <rect x="4" y="12" width="56" height="40" rx="8" fill="#FF7A6B" stroke="#111111" strokeWidth="4" />
      <rect x="18" y="12" width="6" height="40" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
      <rect x="40" y="12" width="6" height="40" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
      {done && (
        <>
          {/* all packed: a check mark badge */}
          <circle cx="50" cy="14" r="11" fill="#111111" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M44.5 14.5 L48.5 18.5 L55.5 10" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  )
}
