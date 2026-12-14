// Flat suitcase drawing: bold near-black outline, coral and white fill. A check mark badge shows when everything is packed.
// `open` draws it open, seen from the front, with clothes inside: only the big one beside the packed list uses it.
export function Suitcase({ className = 'h-12 w-14', done = false, open = false }: { className?: string; done?: boolean; open?: boolean }) {
  if (open) {
    return (
      <svg viewBox="0 0 64 56" className={`shrink-0 ${className}`} aria-hidden="true">
        {/* lid tipped back behind: dark lining with a cream tag and a strap */}
        <path d="M11 30 L7 3 H55 L51 30 Z" fill="#FF7A6B" stroke="#111111" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M15 27 L12 7 H50 L47 27 Z" fill="#1F3A2E" />
        <rect x="16" y="10" width="7" height="10" fill="#F3E6D8" />
        <path d="M14 15 H48 M14 18.5 H48" stroke="#FF7A6B" strokeWidth="1.6" />
        {/* inside the case: clothes and sunnies */}
        <path d="M8 30 H54 L60 38 H4 Z" fill="#1F3A2E" stroke="#111111" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M10 37 L13 32 H30 L33 37 Z" fill="#FFFFFF" stroke="#111111" strokeWidth="1.8" />
        <path d="M31 37 L32 32 H50 L55 37 Z" fill="#F3E6D8" stroke="#111111" strokeWidth="1.8" />
        <circle cx="25" cy="34.5" r="2.6" fill="#111111" stroke="#FF7A6B" strokeWidth="1.6" />
        <circle cx="32" cy="34.5" r="2.6" fill="#111111" stroke="#FF7A6B" strokeWidth="1.6" />
        {/* front of the case, with a handle and two latches */}
        <rect x="3" y="37" width="58" height="16" rx="5" fill="#FF7A6B" stroke="#111111" strokeWidth="3.5" />
        <path d="M25 47 V43.5 H39 V47" fill="none" stroke="#111111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="9" y="42" width="5" height="3" rx="1.5" fill="#F3E6D8" stroke="#111111" strokeWidth="1.2" />
        <rect x="50" y="42" width="5" height="3" rx="1.5" fill="#F3E6D8" stroke="#111111" strokeWidth="1.2" />
      </svg>
    )
  }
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
