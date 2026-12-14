import { useState, type FormEvent, type ReactNode } from 'react'
import { AppHeader, Chip, MainButton, SectionTitle } from '@/components/ui-bits'
import {
  AROUND_NAMES,
  WEATHER_NAMES,
  tripDays,
  type Answers,
  type GettingAround,
  type GettingThere,
  type StartingLists,
  type Weather,
} from '@/lib/packing'

export interface TripStart {
  name: string
  leave: string
  back: string
  answers: Answers
}

const WEATHERS: Weather[] = ['cold', 'warm', 'hot']
const THERES: GettingThere[] = ['flying', 'driving']
const AROUNDS: GettingAround[] = ['walking', 'driving']

function Question({ title, children, error }: { title: string; children: ReactNode; error?: string }) {
  return (
    <fieldset className="border-b-4 border-line py-section">
      <legend className="contents">
        <SectionTitle>{title}</SectionTitle>
      </legend>
      <div className="mt-item flex flex-wrap gap-item">{children}</div>
      {error && <p className="mt-item text-small font-bold">{error}</p>}
    </fieldset>
  )
}

export function TripQuestions({
  lists,
  onDone,
  initial,
  title = 'New trip',
  submitLabel = 'Make my list',
  backTo = '#/',
  backLabel = 'My trips',
}: {
  lists: StartingLists
  onDone: (t: TripStart) => void
  initial?: TripStart
  title?: string
  submitLabel?: string
  backTo?: string
  backLabel?: string
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [leave, setLeave] = useState(initial?.leave ?? '')
  const [back, setBack] = useState(initial?.back ?? '')
  const [day, setDay] = useState<Weather | undefined>(initial?.answers.day)
  const [night, setNight] = useState<Weather | undefined>(initial?.answers.night)
  const [there, setThere] = useState<GettingThere | undefined>(initial?.answers.there)
  const [around, setAround] = useState<GettingAround[]>(initial?.answers.around ?? [])
  const [activities, setActivities] = useState<string[]>(initial?.answers.activities ?? [])
  const [tried, setTried] = useState(false)
  const [sent, setSent] = useState(false)

  const days = leave && back ? tripDays(leave, back) : 0
  const errors = {
    name: name.trim() ? '' : 'Give your trip a name.',
    dates: !leave || !back ? 'Pick both dates.' : days === 0 ? 'The date you come back is before the date you leave.' : '',
    day: day ? '' : 'Pick the daytime weather.',
    night: night ? '' : 'Pick the nighttime weather.',
    there: there ? '' : 'Pick how you get there.',
    around: around.length ? '' : 'Pick how you get around.',
  }
  const ok = Object.values(errors).every((e) => !e)
  const show = (e: string) => (tried ? e : undefined)

  function toggleActivity(id: string) {
    setActivities((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]))
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (sent || !ok || !day || !night || !there || !around.length) return
    setSent(true)
    onDone({ name: name.trim(), leave, back, answers: { day, night, there, around, activities } })
  }

  // Phone browsers give date boxes a fixed minimum width, which pushed them into each other.
  const dateClass = 'appearance-none text-left min-h-[2.875rem]'
  const inputClass =
    'block w-full min-w-0 rounded-tag border-[3px] border-ink bg-line px-3 py-2 text-body text-ink outline-none focus:border-coral'

  return (
    <>
      <AppHeader
        back={{ label: backLabel, href: backTo }}
        title={<h1 className="font-heading text-title leading-none font-bold tracking-[0.02em] uppercase">{title}</h1>}
      />
      <form onSubmit={submit} noValidate className="flex flex-col pb-10">
        <div className="border-b-4 border-line py-section">
          <label className="block">
            <SectionTitle>Trip name</SectionTitle>
            <input
              className={`mt-item ${inputClass}`}
              value={name}
              maxLength={60}
              placeholder="Lisbon"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          {show(errors.name) && <p className="mt-item text-small font-bold">{errors.name}</p>}
          <div className="mt-section grid grid-cols-2 gap-3">
            <label className="block min-w-0">
              <SectionTitle>Leave</SectionTitle>
              <input type="date" className={`mt-item ${inputClass} ${dateClass}`} value={leave} onChange={(e) => setLeave(e.target.value)} />
            </label>
            <label className="block min-w-0">
              <SectionTitle>Come back</SectionTitle>
              <input
                type="date"
                className={`mt-item ${inputClass} ${dateClass}`}
                value={back}
                min={leave || undefined}
                onChange={(e) => setBack(e.target.value)}
              />
            </label>
          </div>
          {days > 0 && <p className="mt-item text-small font-bold">{days} {days === 1 ? 'day' : 'days'}</p>}
          {show(errors.dates) && <p className="mt-item text-small font-bold">{errors.dates}</p>}
        </div>

        <Question title="Daytime weather" error={show(errors.day)}>
          {WEATHERS.map((w) => (
            <Chip key={w} selected={day === w} onClick={() => setDay(w)}>
              {WEATHER_NAMES[w]}
            </Chip>
          ))}
        </Question>
        <Question title="Nighttime weather" error={show(errors.night)}>
          {WEATHERS.map((w) => (
            <Chip key={w} selected={night === w} onClick={() => setNight(w)}>
              {WEATHER_NAMES[w]}
            </Chip>
          ))}
        </Question>
        <Question title="Getting there" error={show(errors.there)}>
          {THERES.map((t) => (
            <Chip key={t} selected={there === t} onClick={() => setThere(t)}>
              {t === 'flying' ? 'Flying' : 'Driving'}
            </Chip>
          ))}
        </Question>
        <Question title="Getting around" error={show(errors.around)}>
          {AROUNDS.map((a) => (
            <Chip
              key={a}
              role="checkbox"
              selected={around.includes(a)}
              onClick={() => setAround((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : AROUNDS.filter((x) => x === a || cur.includes(x))))}
            >
              {AROUND_NAMES[a]}
            </Chip>
          ))}
        </Question>
        <Question title="Activities">
          {lists.activities.map((a) => (
            <Chip key={a.id} role="checkbox" selected={activities.includes(a.id)} onClick={() => toggleActivity(a.id)}>
              {a.name}
            </Chip>
          ))}
        </Question>

        <MainButton type="submit" disabled={sent} className="mt-section self-start">
          {submitLabel}
        </MainButton>
        {tried && !ok && <p className="mt-item text-small font-bold">Check the answers above.</p>}
      </form>
    </>
  )
}
