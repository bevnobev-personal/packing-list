import { Suitcase } from '@/components/Suitcase'
import { AppHeader, SectionTitle } from '@/components/ui-bits'
import { daysLabel, formatDates } from '@/lib/dates'
import { groupByCategory, splitCategory, stillToPack, tripDays, type Trip, type TripItem } from '@/lib/packing'

function Checkbox({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-6 shrink-0 place-items-center rounded-checkbox border-[3px] border-ink ${
        checked ? 'bg-coral' : 'bg-line'
      }`}
    >
      {checked && (
        <svg viewBox="0 0 16 16" className="size-4">
          <path d="M3 8.5l3 3 7-7" fill="none" stroke="#1F3A2E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  )
}

function ItemList({ items, onToggle }: { items: TripItem[]; onToggle: (key: string, packed: boolean) => void }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.key} className="border-b-2 border-line last:border-b-0">
          <label className="flex cursor-pointer items-center gap-3 py-2">
            <input
              type="checkbox"
              className="sr-only"
              checked={item.packed}
              onChange={(e) => onToggle(item.key, e.target.checked)}
            />
            <Checkbox checked={item.packed} />
            <span className={`text-body ${item.packed ? 'line-through decoration-2' : ''}`}>{item.name}</span>
          </label>
        </li>
      ))}
    </ul>
  )
}

function CategoryItems({ items, onToggle }: { items: TripItem[]; onToggle: (key: string, packed: boolean) => void }) {
  const parts = splitCategory(items)
  if (!parts.split) return <div className="mt-item"><ItemList items={items} onToggle={onToggle} /></div>
  const sub = (title: string, list: TripItem[]) =>
    list.length > 0 && (
      <div className="mt-item">
        <h3 className="font-heading text-small font-bold tracking-[0.06em] text-ink-green uppercase">{title}</h3>
        <div className="pl-6"><ItemList items={list} onToggle={onToggle} /></div>
      </div>
    )
  return (
    <>
      {sub('Clothes', parts.clothes)}
      {sub('Accessories', parts.accessories)}
      {parts.shoes.length > 0 && <div className="mt-item"><ItemList items={parts.shoes} onToggle={onToggle} /></div>}
    </>
  )
}

export function PackingBoard({ trip, onToggle }: { trip: Trip; onToggle: (key: string, packed: boolean) => void }) {
  const days = tripDays(trip.leave, trip.back)
  const left = stillToPack(trip.items)
  const total = trip.items.length
  const groups = groupByCategory(trip.items)

  return (
    <>
      <AppHeader
        back={{ label: 'My trips', href: '#/' }}
        title={
          <div className="flex items-center gap-3">
            <Suitcase />
            <div className="min-w-0">
              <h1 className="font-heading text-title leading-none font-bold tracking-[0.02em] break-words uppercase">
                {trip.name}, {daysLabel(days)}
              </h1>
              <p className="mt-1 text-small">{formatDates(trip.leave, trip.back)}</p>
            </div>
          </div>
        }
      />

      <div className="sticky top-0 z-10 -mx-screen bg-aqua px-screen py-3">
        <div className="flex items-baseline justify-between">
          <SectionTitle>Still to pack</SectionTitle>
          <span className="font-heading text-2xl font-bold" aria-live="polite">
            {left}
          </span>
        </div>
        <div
          className="mt-1 h-3 overflow-hidden rounded-chip bg-line"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={total - left}
          aria-label="Packed"
        >
          <div className="h-full bg-coral" style={{ width: total ? `${((total - left) / total) * 100}%` : '0%' }} />
        </div>
        {total > 0 && left === 0 && <p className="mt-1 text-small font-bold">All packed.</p>}
      </div>

      <div className="lg:grid lg:grid-cols-[1fr_260px] lg:gap-10">
      <main className="flex flex-col gap-section pb-10">
        {groups.map((g, n) => (
          <section key={g.name}>
            <div className="flex items-center gap-2 rounded-tag bg-tag px-3 py-2">
              <span className="grid size-7 place-items-center rounded-badge bg-coral font-heading text-category font-bold text-ink-green">
                {n + 1}
              </span>
              <h2 className="font-heading text-category font-bold tracking-[0.02em] text-ink-green uppercase">{g.name}</h2>
            </div>
            <CategoryItems items={g.items} onToggle={onToggle} />
          </section>
        ))}
      </main>
      <aside className="hidden lg:block" aria-label="Suitcase">
        <div className="sticky top-28 flex flex-col items-center gap-item pt-2 text-center">
          <Suitcase className="h-44 w-52" />
          <p className="font-heading text-category font-bold tracking-[0.02em] uppercase">
            {total - left} of {total} packed
          </p>
        </div>
      </aside>
      </div>
    </>
  )
}
