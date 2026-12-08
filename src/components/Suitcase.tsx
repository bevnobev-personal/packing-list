// Flat suitcase drawing: bold near-black outline, coral and white fill.
// Open shows the lid tipped back and the white inside; closed is the shut case with its handle.
export function Suitcase({ className = 'h-12 w-14', open = false }: { className?: string; open?: boolean }) {
  if (open) {
    return (
      <svg viewBox="0 0 64 56" className={`shrink-0 ${className}`} aria-hidden="true">
        {/* lid, tipped back on its hinge: its white lining faces you */}
        <path d="M9 28 L3 4 H61 L55 28 Z" fill="#FF7A6B" stroke="#111111" strokeWidth="4" strokeLinejoin="round" />
        <path d="M14 24 L10 8 H54 L50 24 Z" fill="#FFFFFF" stroke="#111111" strokeWidth="2.5" strokeLinejoin="round" />
        {/* the case, open at the top, with the same white straps as the closed suitcase */}
        <rect x="4" y="28" width="56" height="24" rx="6" fill="#FF7A6B" stroke="#111111" strokeWidth="4" />
        <rect x="18" y="28" width="6" height="24" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
        <rect x="40" y="28" width="6" height="24" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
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
