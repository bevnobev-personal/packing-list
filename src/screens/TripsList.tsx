import { useRef, useState, type ChangeEvent } from 'react'
import { Suitcase } from '@/components/Suitcase'
import { AppHeader, Confirm, MainButton, SectionTitle } from '@/components/ui-bits'
import { stillToPack, tripDays, type Trip } from '@/lib/packing'
import { daysLabel, formatDates } from '@/lib/dates'
import { readBackup, type AppData } from '@/lib/storage'

const action =
  'rounded-chip border-[3px] border-ink bg-line px-3 py-1 text-small font-bold uppercase tracking-[0.02em] font-heading'

export function TripsList({
  trips,
  onStart,
  onDelete,
  onSaveBackup,
  onOpenBackup,
  notFound,
}: {
  trips: Trip[]
  onStart: () => void
  onDelete: (id: string) => void
  onSaveBackup: () => void
  onOpenBackup: (data: AppData) => void
  notFound?: boolean
}) {
  const [deleting, setDeleting] = useState<Trip>()
  const [opening, setOpening] = useState<{ data: AppData; savedAt?: string }>()
  const [backupNote, setBackupNote] = useState<string>()
  const fileInput = useRef<HTMLInputElement>(null)

  async function pickFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // so the same file can be picked again
    if (!file) return
    const result = readBackup(await file.text())
    if ('error' in result) setBackupNote(result.error)
    else {
      setBackupNote(undefined)
      setOpening(result)
    }
  }

  const backupSummary = (b: { data: AppData; savedAt?: string }) => {
    const n = b.data.trips.length
    const when = b.savedAt ? ` is from ${new Date(b.savedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} and` : ''
    return `This backup${when} has ${n === 1 ? '1 trip' : `${n} trips`}. The trips and lists on this device will be swapped for it.`
  }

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

        <section aria-label="Backup" className="mt-section border-t-4 border-line pt-section">
          <SectionTitle>Backup</SectionTitle>
          <p className="mt-1 text-small">Your trips and lists live only in this browser. Save a backup to keep them safe or move them to another device.</p>
          <div className="mt-item flex flex-wrap gap-2">
            <button
              type="button"
              className={action}
              onClick={() => {
                onSaveBackup()
                setBackupNote('Backup saved to your downloads.')
              }}
            >
              Save a backup
            </button>
            <button type="button" className={action} onClick={() => fileInput.current?.click()}>
              Open a backup
            </button>
            <input ref={fileInput} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={pickFile} />
          </div>
          {backupNote && (
            <p role="status" className="mt-item text-small font-bold">
              {backupNote}
            </p>
          )}
        </section>
      </main>
      {opening && (
        <Confirm
          title="This replaces everything on this device"
          detail={backupSummary(opening)}
          confirmLabel="Use this backup"
          cancelLabel="Keep what's here"
          onConfirm={() => {
            onOpenBackup(opening.data)
            setOpening(undefined)
            setBackupNote('Everything from your backup is back.')
          }}
          onCancel={() => setOpening(undefined)}
        />
      )}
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
