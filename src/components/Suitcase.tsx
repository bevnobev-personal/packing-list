// Flat suitcase drawing: bold near-black outline, coral and white fill.
// Open shows the lid tipped back and the white inside; closed is the shut case with its handle.
export function Suitcase({ className = 'h-12 w-14', open = false }: { className?: string; open?: boolean }) {
  if (open) {
    return (
      <svg viewBox="0 0 64 56" className={`shrink-0 ${className}`} aria-hidden="true">
        <path d="M8 22 L14 4 H50 L56 22" fill="#FF7A6B" stroke="#111111" strokeWidth="4" strokeLinejoin="round" />
        <rect x="4" y="22" width="56" height="30" rx="7" fill="#FF7A6B" stroke="#111111" strokeWidth="4" />
        <rect x="10" y="22" width="44" height="12" rx="3" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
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
