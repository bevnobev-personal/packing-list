import { useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { Suitcase } from '@/components/Suitcase'
import { TripAnswers } from '@/components/TripAnswers'
import { AppHeader, SectionTitle } from '@/components/ui-bits'
import { daysLabel, formatDates } from '@/lib/dates'
import {
  EXTRAS,
  EXTRA_OUTFITS,
  MAX_ITEM_NAME,
  boardGroups,
  splitCategory,
  stillToPack,
  tripDays,
  type BoardGroup,
  type StartingLists,
  type Trip,
  type TripDetails,
  type TripItem,
} from '@/lib/packing'

type Toggle = (key: string, packed: boolean) => void

interface Drag {
  key: string
  name: string
  from: 'list' | 'suitcase'
  x: number
  y: number
  over: boolean
}

/** Is this point over a suitcase (the drawing, or what's inside it)? */
function overSuitcase(x: number, y: number) {
  return document.elementsFromPoint(x, y).some((el) => el.closest('[data-suitcase]'))
}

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

/** Grip you hold to drag an item. Works with a mouse, a finger or a pen. */
function Grip({ label, onStart }: { label: string; onStart: (e: ReactPointerEvent<HTMLButtonElement>) => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title="Drag into the suitcase"
      onPointerDown={onStart}
      className="grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-checkbox active:cursor-grabbing"
    >
      <svg viewBox="0 0 12 18" className="h-4 w-3" aria-hidden="true">
        {[3, 9].map((cx) => [3, 9, 15].map((cy) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.8" fill="#111111" />))}
      </svg>
    </button>
  )
}

function RemoveButton({ name, onRemove }: { name: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Remove ${name}`}
      title="Remove from this trip"
      onClick={onRemove}
      className="grid size-8 shrink-0 place-items-center rounded-checkbox"
    >
      <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
        <path d="M2 2l8 8M10 2l-8 8" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </button>
  )
}

interface RowActions {
  onToggle: Toggle
  onRemove: (key: string) => void
  startDrag: (e: ReactPointerEvent<HTMLButtonElement>, item: TripItem, from: Drag['from']) => void
}

function ItemList({ items, canRemove, actions }: { items: TripItem[]; canRemove: boolean; actions: RowActions }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-1 border-b-2 border-line last:border-b-0">
          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2">
            <input
              type="checkbox"
              className="sr-only"
              checked={item.packed}
              onChange={(e) => actions.onToggle(item.key, e.target.checked)}
            />
            <Checkbox checked={item.packed} />
            <span className={`text-body break-words ${item.packed ? 'line-through decoration-2' : ''}`}>{item.name}</span>
          </label>
          {!item.packed && <Grip label={`Drag ${item.name} into the suitcase`} onStart={(e) => actions.startDrag(e, item, 'list')} />}
          {canRemove && <RemoveButton name={item.name} onRemove={() => actions.onRemove(item.key)} />}
        </li>
      ))}
    </ul>
  )
}

function CategoryItems({ name, items, actions }: { name: string; items: TripItem[]; actions: RowActions }) {
  const parts = splitCategory(items, name)
  if (!parts.split) return <ItemList items={items} canRemove actions={actions} />
  const sub = (title: string, list: TripItem[]) =>
    list.length > 0 && (
      <div className="mt-item">
        <h3 className="font-heading text-small font-bold tracking-[0.06em] text-ink-green uppercase">{title}</h3>
        <div className="pl-6">
          <ItemList items={list} canRemove actions={actions} />
        </div>
      </div>
    )
  return (
    <>
      {sub('Clothes', parts.clothes)}
      {sub('Accessories', parts.accessories)}
      {parts.shoes.length > 0 && <ItemList items={parts.shoes} canRemove actions={actions} />}
    </>
  )
}

const ADD_HINTS: Record<string, string> = {
  [EXTRA_OUTFITS]: 'Add a spare outfit',
  [EXTRAS]: 'Add a one-off item',
}

function AddField({ group, onAdd }: { group: string; onAdd: (text: string) => string | undefined }) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string>()
  const hint = ADD_HINTS[group] ?? `Add clothes for ${group.replace('Outfit day', 'day')}`
  function submit(e: FormEvent) {
    e.preventDefault()
    const err = onAdd(text)
    setError(err)
    if (!err) setText('')
  }
  return (
    <form onSubmit={submit} className="mt-item">
      <div className="flex gap-item">
        <input
          value={text}
          maxLength={MAX_ITEM_NAME}
          onChange={(e) => {
            setText(e.target.value)
            setError(undefined)
          }}
          placeholder={hint}
          aria-label={hint}
          className="min-w-0 flex-1 rounded-button border-[3px] border-ink bg-line px-3 py-1.5 text-body"
        />
        <button
          type="submit"
          className="rounded-button border-[3px] border-ink bg-coral px-4 font-heading text-category font-bold tracking-[0.02em] uppercase"
        >
          Add
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-1 text-small font-bold">
          {error}
        </p>
      )}
    </form>
  )
}

function Group({
  group,
  actions,
  onAdd,
}: {
  group: BoardGroup
  actions: RowActions
  onAdd: (category: string, text: string) => string | undefined
}) {
  const typed = group.kind === 'outfit' || group.kind === 'extras'
  return (
    <section aria-label={group.name}>
      <div className="rounded-tag bg-tag px-3 py-2">
        <h2 className="font-heading text-category font-bold tracking-[0.02em] text-ink-green uppercase">{group.name}</h2>
      </div>
      <div className="mt-item">
        {group.kind === 'list' ? (
          <CategoryItems name={group.name} items={group.items} actions={actions} />
        ) : (
          <ItemList items={group.items} canRemove={group.kind !== 'always'} actions={actions} />
        )}
        {typed && <AddField group={group.name} onAdd={(text) => onAdd(group.name, text)} />}
      </div>
    </section>
  )
}

/** What's in the suitcase: packed items you can drag back out. */
function Inside({ packed, startDrag }: { packed: TripItem[]; startDrag: RowActions['startDrag'] }) {
  if (packed.length === 0) return <p className="text-small">Nothing packed yet. Drag items here.</p>
  return (
    <ul className="flex flex-wrap gap-2" aria-label="In the suitcase">
      {packed.map((item) => (
        <li key={item.key}>
          <button
            type="button"
            onPointerDown={(e) => startDrag(e, item, 'suitcase')}
            aria-label={`Drag ${item.name} out of the suitcase`}
            className="max-w-[14rem] cursor-grab touch-none truncate rounded-chip border-2 border-ink bg-line px-3 py-1 text-small font-semibold active:cursor-grabbing"
          >
            {item.name}
          </button>
        </li>
      ))}
    </ul>
  )
}

export function PackingBoard({
  trip,
  onToggle,
  onAdd,
  onRemove,
  lists,
  onChangeAnswers,
}: {
  trip: Trip
  onToggle: Toggle
  onAdd: (category: string, text: string) => string | undefined
  onRemove: (key: string) => void
  lists: StartingLists
  onChangeAnswers: (d: TripDetails) => void
}) {
  const [drag, setDrag] = useState<Drag | null>(null)
  const [peek, setPeek] = useState(false)
  const days = tripDays(trip.leave, trip.back)
  const left = stillToPack(trip.items)
  const total = trip.items.length
  const closed = total > 0 && left === 0
  const groups = boardGroups(trip)
  const packed = trip.items.filter((i) => i.packed)

  function startDrag(e: ReactPointerEvent<HTMLButtonElement>, item: TripItem, from: Drag['from']) {
    if (e.button !== 0) return
    e.preventDefault()
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    let state: Drag = { key: item.key, name: item.name, from, x: e.clientX, y: e.clientY, over: from === 'suitcase' }
    setDrag(state)
    const move = (ev: PointerEvent) => {
      state = { ...state, x: ev.clientX, y: ev.clientY, over: overSuitcase(ev.clientX, ev.clientY) }
      setDrag(state)
    }
    const end = (ev: PointerEvent) => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', end)
      el.removeEventListener('pointercancel', end)
      setDrag(null)
      if (ev.type === 'pointercancel') return
      const over = overSuitcase(ev.clientX, ev.clientY)
      if (from === 'list' && over) onToggle(item.key, true)
      if (from === 'suitcase' && !over) onToggle(item.key, false)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', end)
    el.addEventListener('pointercancel', end)
  }

  const actions: RowActions = { onToggle, onRemove, startDrag }
  const target = drag?.from === 'list' && drag.over ? 'outline-4 outline-offset-4 outline-coral outline-dashed' : ''
  const suitcaseLabel = closed ? 'Suitcase, closed: all packed' : 'Suitcase'

  return (
    <>
      <AppHeader
        back={{ label: 'My trips', href: '#/' }}
        title={
          <div className="flex items-center gap-3">
            <Suitcase done={closed} />
            <div className="min-w-0">
              <h1 className="font-heading text-title leading-none font-bold tracking-[0.02em] break-words uppercase">
                {trip.name}, {daysLabel(days)}
              </h1>
              <p className="mt-1 text-small">
                {formatDates(trip.leave, trip.back)} ·{' '}
                <a href={`#/trip/${trip.id}/change`} className="font-bold underline underline-offset-4">
                  Change trip
                </a>
              </p>
            </div>
          </div>
        }
      />

      <TripAnswers trip={trip} lists={lists} onChange={onChangeAnswers} />

      <div className="sticky top-0 z-10 -mx-screen bg-aqua px-screen py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-suitcase
            onClick={() => setPeek((p) => !p)}
            aria-expanded={peek}
            aria-label={`${suitcaseLabel}. Show what's inside`}
            className={`rounded-checkbox lg:hidden ${target}`}
          >
            <Suitcase done={closed} className="h-10 w-12" />
          </button>
          <div className="min-w-0 flex-1">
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
          </div>
        </div>
        {closed && <p className="mt-1 text-small font-bold">All packed.</p>}
        {peek && (
          <div data-suitcase className="mt-item rounded-tag border-[3px] border-ink bg-tag p-3 lg:hidden">
            <p className="mb-2 font-heading text-category font-bold tracking-[0.02em] uppercase">In the suitcase</p>
            <div className="max-h-32 overflow-y-auto overscroll-contain">
              <Inside packed={packed} startDrag={startDrag} />
            </div>
          </div>
        )}
      </div>

      <div className="lg:grid lg:grid-cols-[1fr_280px] lg:gap-10">
        <main className="flex flex-col gap-section pb-10">
          {groups.map((g) => (
            <Group key={g.name} group={g} actions={actions} onAdd={onAdd} />
          ))}
        </main>
        <aside className="hidden lg:block" aria-label="Suitcase">
          <div
            data-suitcase
            className={`sticky top-28 flex flex-col items-center gap-item rounded-tag pt-2 pb-4 text-center ${target}`}
          >
            <Suitcase done={closed} open={!closed} className="h-44 w-52" />
            <p className="font-heading text-category font-bold tracking-[0.02em] uppercase">
              {closed ? 'All packed' : `${total - left} of ${total} packed`}
            </p>
            <div className="max-h-[45vh] w-full overflow-y-auto overscroll-contain rounded-tag border-[3px] border-line p-2">
              <Inside packed={packed} startDrag={startDrag} />
            </div>
          </div>
        </aside>
      </div>

      {drag && (
        <div
          className="pointer-events-none fixed z-50 rounded-chip border-2 border-ink bg-coral px-3 py-1 text-small font-bold text-ink-green"
          style={{ left: drag.x + 8, top: drag.y + 8 }}
        >
          {drag.name}
        </div>
      )}
    </>
  )
}
