import { Suitcase } from '@/components/Suitcase'
import { AppHeader, MainButton, SectionTitle } from '@/components/ui-bits'
import { stillToPack, tripDays, type Trip } from '@/lib/packing'
import { daysLabel, formatDates } from '@/lib/dates'

export function TripsList({ trips, onStart, notFound }: { trips: Trip[]; onStart: () => void; notFound?: boolean }) {
  return (
    <>
      <AppHeader
        title={
          <div className="flex items-center gap-3">
            <Suitcase />
            <h1 className="font-heading text-title leading-none font-bold tracking-[0.02em] uppercase">Packing list</h1>
          </div>
        }
      />

      <main className="flex flex-1 flex-col py-section">
        {notFound && (
          <p role="status" className="mb-section rounded-tag bg-tag px-3 py-2 text-body text-ink-green">
            That trip isn't here. It may have been saved on another device.
          </p>
        )}
        {trips.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-section pb-24 text-center">
            <Suitcase className="h-24 w-28" />
            <p className="max-w-xs text-body">Answer a few questions about your trip and get a packing list.</p>
            <MainButton onClick={onStart} className="px-10 py-4 text-2xl">
              Start a trip
            </MainButton>
          </div>
        ) : (
          <>
            <SectionTitle>My trips</SectionTitle>
            <ul className="mt-item flex flex-col">
              {trips.map((t) => {
                const left = stillToPack(t.items)
                return (
                  <li key={t.id} className="border-b-4 border-line">
                    <a href={`#/trip/${t.id}`} className="flex items-center justify-between gap-3 py-3">
                      <span className="min-w-0">
                        <span className="block truncate font-heading text-xl font-bold tracking-[0.02em] uppercase">
                          {t.name}
                        </span>
                        <span className="text-small">
                          {formatDates(t.leave, t.back)} · {daysLabel(tripDays(t.leave, t.back))}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-badge bg-coral px-2 py-1 text-small font-bold text-ink-green">
                        {left === 0 ? 'Packed' : `${left} to pack`}
                      </span>
                    </a>
                  </li>
                )
              })}
            </ul>
            <MainButton onClick={onStart} className="mt-section self-start">
              Start a trip
            </MainButton>
          </>
        )}
      </main>
    </>
  )
}
