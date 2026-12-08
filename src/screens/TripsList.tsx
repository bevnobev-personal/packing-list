import { useState } from 'react'
import { Suitcase } from '@/components/Suitcase'
import { AppHeader, Confirm, MainButton, SectionTitle } from '@/components/ui-bits'
import { stillToPack, tripDays, type Trip } from '@/lib/packing'
import { daysLabel, formatDates } from '@/lib/dates'

const action =
  'rounded-chip border-[3px] border-ink bg-line px-3 py-1 text-small font-bold uppercase tracking-[0.02em] font-heading'

export function TripsList({
  trips,
  onStart,
  onDelete,
  notFound,
}: {
  trips: Trip[]
  onStart: () => void
  onDelete: (id: string) => void
  notFound?: boolean
}) {
  const [deleting, setDeleting] = useState<Trip>()
  return (
    <>
      <AppHeader
        title={
          <div className="flex items-center gap-3">
            <Suitcase />
            <h1 className="min-w-0 flex-1 font-heading text-title leading-none font-bold tracking-[0.02em] uppercase">
              Packing list
            </h1>
            <a href="#/lists" className={action}>
              My lists
            </a>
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
                  <li key={t.id} className="border-b-4 border-line pb-3">
                    <a href={`#/trip/${t.id}`} className="flex items-center justify-between gap-3 pt-3 pb-2">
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
                    <div className="flex flex-wrap gap-2">
                      <a href={`#/trip/${t.id}/change`} className={action} aria-label={`Change ${t.name}`}>
                        Change
                      </a>
                      <a href={`#/trip/${t.id}/copy`} className={action} aria-label={`Copy ${t.name}`}>
                        Copy
                      </a>
                      <button type="button" onClick={() => setDeleting(t)} className={action} aria-label={`Delete ${t.name}`}>
                        Delete
                      </button>
                    </div>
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
      {deleting && (
        <Confirm
          title="Delete this trip?"
          detail={`${deleting.name} and everything packed for it will be gone.`}
          confirmLabel="Delete"
          cancelLabel="Keep it"
          onConfirm={() => {
            onDelete(deleting.id)
            setDeleting(undefined)
          }}
          onCancel={() => setDeleting(undefined)}
        />
      )}
    </>
  )
}
