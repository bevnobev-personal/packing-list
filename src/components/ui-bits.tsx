import type { ButtonHTMLAttributes, ReactNode } from 'react'

/** The main coral button: Oswald, uppercase, softly rounded. */
export function MainButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`rounded-button border-4 border-ink bg-coral px-6 py-3 font-heading text-lg font-bold tracking-[0.02em] text-ink uppercase transition-transform active:translate-y-px disabled:opacity-50 ${className}`}
    />
  )
}

/** A pill you pick: coral when chosen. */
export function Chip({
  selected,
  onClick,
  children,
  role = 'radio',
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
  role?: 'radio' | 'checkbox'
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      onClick={onClick}
      className={`rounded-chip border-[3px] border-ink px-4 py-1.5 text-body font-semibold ${
        selected ? 'bg-coral text-ink-green' : 'bg-line text-ink'
      }`}
    >
      {children}
    </button>
  )
}

/** Uppercase Oswald heading used for sections and categories. */
export function SectionTitle({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={`font-heading text-category font-bold tracking-[0.02em] uppercase ${className}`}>{children}</h2>
  )
}

export function AppHeader({ title, back }: { title: ReactNode; back?: { label: string; href: string } }) {
  return (
    <header className="border-b-4 border-line py-section">
      {back && (
        <a href={back.href} className="mb-2 inline-block text-small font-bold uppercase underline underline-offset-4">
          ← {back.label}
        </a>
      )}
      {title}
    </header>
  )
}

/** A small confirm box over the page. Escape or "cancel" closes it without doing anything. */
export function Confirm({
  title,
  detail,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  title: string
  detail?: ReactNode
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-ink/40 px-screen"
      onClick={onCancel}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel()
        if (e.key === 'Tab') {
          // keep the keyboard inside the box
          const buttons = [...e.currentTarget.querySelectorAll('button')]
          const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
          e.preventDefault()
          buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus()
        }
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-tag border-4 border-ink bg-tag p-5"
      >
        <h2 id="confirm-title" className="font-heading text-2xl font-bold tracking-[0.02em] text-ink-green uppercase">
          {title}
        </h2>
        {detail && <p className="mt-item text-body text-ink-green">{detail}</p>}
        <div className="mt-section flex flex-wrap gap-3">
          <MainButton onClick={onConfirm}>
            {confirmLabel}
          </MainButton>
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="rounded-button border-4 border-ink bg-line px-6 py-3 font-heading text-lg font-bold tracking-[0.02em] uppercase"
          >
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
