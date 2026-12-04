function Suitcase() {
  return (
    <svg
      viewBox="0 0 64 56"
      className="h-12 w-14 shrink-0"
      aria-hidden="true"
    >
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

function App() {
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-3xl flex-col px-screen">
      <header className="flex items-center gap-3 border-b-4 border-line py-section">
        <Suitcase />
        <h1 className="font-heading text-title leading-none font-bold tracking-[0.02em] uppercase">
          Packing list
        </h1>
      </header>

      <main className="flex flex-1 flex-col py-section">
        <h2 className="font-heading text-category font-bold tracking-[0.02em] uppercase">
          My trips
        </h2>
        <p className="mt-item text-body">Your saved trips will show up here.</p>
      </main>
    </div>
  )
}

export default App
