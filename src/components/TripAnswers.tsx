import { useState, type ReactNode } from 'react'
import { Chip } from '@/components/ui-bits'
import {
  AROUND_NAMES,
  THERE_NAMES,
  WEATHER_NAMES,
  tripDays,
  type GettingAround,
  toggleAround,
  type GettingThere,
  type StartingLists,
  type Trip,
  type TripDetails,
  type Weather,
} from '@/lib/packing'

const WEATHERS: Weather[] = ['cold', 'warm', 'hot']
const THERES: GettingThere[] = ['flying', 'driving']
const AROUNDS: GettingAround[] = ['walking', 'driving']

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={title} className="py-2">
      <p className="font-heading text-small font-bold tracking-[0.06em] uppercase">{title}</p>
      <div className="mt-1 flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

/**
 * The trip's answers, right on the Packing board. Each tap changes the trip at once: new answers add
 * their items unpacked, answers taken away take their items off.
 */
export function TripAnswers({ trip, lists, onChange }: { trip: Trip; lists: StartingLists; onChange: (d: TripDetails) => void }) {
  const [open, setOpen] = useState(false)
  const [dateError, setDateError] = useState<string>()
  const a = trip.answers
  const set = (answers: Partial<Trip['answers']>) =>
    onChange({ name: trip.name, leave: trip.leave, back: trip.back, answers: { ...a, ...answers } })
  const setDates = (leave: string, back: string) => {
    if (!leave || !back || tripDays(leave, back) === 0) {
      setDateError('The date you come back is before the date you leave.')
      return
    }
    setDateError(undefined)
    onChange({ name: trip.name, leave, back, answers: a })
  }
  const activityNames = a.activities.map((id) => lists.activities.find((x) => x.id === id)?.name).filter(Boolean)
  const summary = [
    a.day === a.night ? `${WEATHER_NAMES[a.day]} day and night` : `${WEATHER_NAMES[a.day]} day`,
    a.day === a.night ? null : `${WEATHER_NAMES[a.night]} night`,
    THERE_NAMES[a.there] === 'Driving there' ? 'Driving' : THERE_NAMES[a.there],
    ...a.around.map((x) => AROUND_NAMES[x]),
    ...activityNames,
  ]
    .filter(Boolean)
    .join(' · ')

  const date = 'min-w-0 appearance-none rounded-tag border-[3px] border-ink bg-line px-2 py-1 text-left text-small'

  return (
    <div className="mt-section rounded-tag border-[3px] border-ink">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 px-3 py-2 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block font-heading text-category font-bold tracking-[0.02em] uppercase">Trip answers</span>
          <span className="block text-small">{summary}</span>
        </span>
        <svg viewBox="0 0 12 8" className={`h-2 w-3 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true">
          <path d="M1 1l5 5 5-5" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="border-t-[3px] border-ink px-3 pb-3">
          <p className="pt-2 text-small">Changes update your list right away. Packed items stay packed.</p>
          <Row title="Dates">
            <input type="date" aria-label="Leave" value={trip.leave} onChange={(e) => setDates(e.target.value, trip.back)} className={date} />
            <span className="self-center text-small">to</span>
            <input type="date" aria-label="Come back" value={trip.back} min={trip.leave} onChange={(e) => setDates(trip.leave, e.target.value)} className={date} />
          </Row>
          {dateError && <p className="text-small font-bold">{dateError}</p>}
          <Row title="Daytime weather">
            {WEATHERS.map((w) => (
              <Chip key={w} selected={a.day === w} onClick={() => set({ day: w })}>
                {WEATHER_NAMES[w]}
              </Chip>
            ))}
          </Row>
          <Row title="Nighttime weather">
            {WEATHERS.map((w) => (
              <Chip key={w} selected={a.night === w} onClick={() => set({ night: w })}>
                {WEATHER_NAMES[w]}
              </Chip>
            ))}
          </Row>
          <Row title="Getting there">
            {THERES.map((t) => (
              <Chip key={t} selected={a.there === t} onClick={() => set({ there: t })}>
                {t === 'flying' ? 'Flying' : 'Driving'}
              </Chip>
            ))}
          </Row>
          <Row title="Getting around">
            {AROUNDS.map((x) => (
              <Chip key={x} role="checkbox" selected={a.around.includes(x)} onClick={() => set({ around: toggleAround(a.around, x) })}>
                {AROUND_NAMES[x]}
              </Chip>
            ))}
          </Row>
          <Row title="Activities">
            {lists.activities.map((act) => {
              const on = a.activities.includes(act.id)
              return (
                <Chip
                  key={act.id}
                  role="checkbox"
                  selected={on}
                  onClick={() => set({ activities: on ? a.activities.filter((x) => x !== act.id) : [...a.activities, act.id] })}
                >
                  {act.name}
                </Chip>
              )
            })}
          </Row>
        </div>
      )}
    </div>
  )
}
