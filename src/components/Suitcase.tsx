// Flat suitcase drawing: bold near-black outline, coral and white fill.
// Open shows the lid standing up behind and the white inside; closed is the shut case with its handle.
export function Suitcase({ className = 'h-12 w-14', open = false }: { className?: string; open?: boolean }) {
  if (open) {
    return (
      <svg viewBox="0 0 64 56" className={`shrink-0 ${className}`} aria-hidden="true">
        {/* lid standing up behind, its inside with a zip pocket facing you */}
        <rect x="8" y="3" width="48" height="21" rx="5" fill="#FF7A6B" stroke="#111111" strokeWidth="4" />
        <rect x="13" y="7" width="38" height="13" rx="2" fill="#D9584A" stroke="#111111" strokeWidth="2.5" />
        <path d="M13 13.5 H51" stroke="#111111" strokeWidth="2" />
        {/* the open case, seen from a little above: darker inside, coral rim */}
        <path d="M8 24 H56 L61 36 H3 Z" fill="#FF7A6B" stroke="#111111" strokeWidth="4" strokeLinejoin="round" />
        <path d="M12 27.5 H52 L56 33 H8 Z" fill="#D9584A" stroke="#111111" strokeWidth="2" strokeLinejoin="round" />
        {/* front of the case, with the same white straps as the closed suitcase */}
        <rect x="3" y="36" width="58" height="17" rx="5" fill="#FF7A6B" stroke="#111111" strokeWidth="4" />
        <rect x="18" y="36" width="6" height="17" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
        <rect x="40" y="36" width="6" height="17" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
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
    </svg>
  )
}
