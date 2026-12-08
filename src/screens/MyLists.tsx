import { useState, type FormEvent, type ReactNode } from 'react'
import { AppHeader, Chip, Confirm } from '@/components/ui-bits'
import {
  FIXED_LISTS,
  addActivity,
  addListItem,
  deleteActivity,
  kindOf,
  listItems,
  removeListItem,
  renameActivity,
  renameListItem,
  type ListId,
  type Result,
} from '@/lib/myLists'
import { MAX_ITEM_NAME, type ItemKind, type StartingLists } from '@/lib/packing'

const KINDS: { id: ItemKind; label: string }[] = [
  { id: 'clothes', label: 'Clothes' },
  { id: 'accessories', label: 'Accessory' },
  { id: 'shoes', label: 'Shoes' },
]
const KIND_LABEL: Record<ItemKind, string> = { clothes: 'clothes', accessories: 'accessory', shoes: 'shoes' }

const field = 'min-w-0 flex-1 rounded-button border-[3px] border-ink bg-line px-3 py-1.5 text-body'
const coralButton =
  'rounded-button border-[3px] border-ink bg-coral px-4 py-1.5 font-heading text-category font-bold tracking-[0.02em] uppercase'
const plainButton =
  'rounded-chip border-[3px] border-ink bg-line px-3 py-1 font-heading text-small font-bold tracking-[0.02em] uppercase'

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="grid size-8 shrink-0 place-items-center rounded-checkbox">
      {children}
    </button>
  )
}

const Pencil = () => (
  <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
    <path d="M3 13l1-4 7-7 3 3-7 7-4 1z" fill="#FFFFFF" stroke="#111111" strokeWidth="2" strokeLinejoin="round" />
  </svg>
)
const Cross = () => (
  <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
    <path d="M2 2l8 8M10 2l-8 8" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
)

/** A one-line text box that saves on Enter or "Save", and cancels on Escape or "Cancel". */
function InlineEdit({
  value,
  label,
  onSave,
  onCancel,
}: {
  value: string
  label: string
  onSave: (text: string) => string | undefined
  onCancel: () => void
}) {
  const [text, setText] = useState(value)
  const [error, setError] = useState<string>()
  function submit(e: FormEvent) {
    e.preventDefault()
    setError(onSave(text))
  }
  return (
    <form onSubmit={submit} className="w-full py-1">
      <div className="flex gap-2">
        <input
          autoFocus
          value={text}
          maxLength={MAX_ITEM_NAME}
          aria-label={label}
          onChange={(e) => {
            setText(e.target.value)
            setError(undefined)
          }}
          onKeyDown={(e) => e.key === 'Escape' && onCancel()}
          className={field}
        />
        <button type="submit" className={coralButton}>
          Save
        </button>
        <button type="button" onClick={onCancel} className={plainButton}>
          Cancel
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

function ListSection({
  id,
  title,
  lists,
  onChange,
  activity,
  onDeleteActivity,
}: {
  id: ListId
  title: string
  lists: StartingLists
  onChange: (r: Result) => string | undefined
  activity?: string
  onDeleteActivity?: () => void
}) {
  const items = listItems(lists, id)
  const always = id === 'always'
  const [editing, setEditing] = useState<number | 'title'>()
  const [text, setText] = useState('')
  const [kind, setKind] = useState<ItemKind>('accessories')
  const [error, setError] = useState<string>()

  function add(e: FormEvent) {
    e.preventDefault()
    const err = onChange(addListItem(lists, id, text, always ? 'accessories' : kind))
    setError(err)
    if (!err) setText('')
  }

  return (
    <section aria-label={title}>
      <div className="flex min-h-11 items-center gap-2 rounded-tag bg-tag px-3 py-1">
        {editing === 'title' && activity ? (
          <InlineEdit
            value={title}
            label={`New name for ${title}`}
            onSave={(t) => {
              const err = onChange(renameActivity(lists, activity, t))
              if (!err) setEditing(undefined)
              return err
            }}
            onCancel={() => setEditing(undefined)}
          />
        ) : (
          <>
            <h2 className="min-w-0 flex-1 font-heading text-category font-bold tracking-[0.02em] break-words text-ink-green uppercase">
              {title}
            </h2>
            {activity && (
              <>
                <IconButton label={`Rename ${title}`} onClick={() => setEditing('title')}>
                  <Pencil />
                </IconButton>
                <IconButton label={`Delete ${title}`} onClick={() => onDeleteActivity?.()}>
                  <Cross />
                </IconButton>
              </>
            )}
          </>
        )}
      </div>

      <ul className="mt-item">
        {items.length === 0 && <li className="py-2 text-small">Nothing on this list yet.</li>}
        {items.map((name, n) => (
          <li key={`${n}-${name}`} className="flex items-center gap-1 border-b-2 border-line last:border-b-0">
            {editing === n ? (
              <InlineEdit
                value={name}
                label={`New name for ${name}`}
                onSave={(t) => {
                  const err = onChange(renameListItem(lists, id, n, t))
                  if (!err) setEditing(undefined)
                  return err
                }}
                onCancel={() => setEditing(undefined)}
              />
            ) : (
              <>
                <span className="min-w-0 flex-1 py-2 text-body break-words">
                  {name}
                  {!always && <span className="ml-2 text-small text-ink-green/80">{KIND_LABEL[kindOf(lists, name)]}</span>}
                </span>
                <IconButton label={`Rename ${name}`} onClick={() => setEditing(n)}>
                  <Pencil />
                </IconButton>
                <IconButton label={`Remove ${name}`} onClick={() => onChange({ lists: removeListItem(lists, id, n) })}>
                  <Cross />
                </IconButton>
              </>
            )}
          </li>
        ))}
      </ul>

      <form onSubmit={add} className="mt-item">
        <div className="flex gap-item">
          <input
            value={text}
            maxLength={MAX_ITEM_NAME}
            placeholder={`Add to ${title}`}
            aria-label={`Add to ${title}`}
            onChange={(e) => {
              setText(e.target.value)
              setError(undefined)
            }}
            className={field}
          />
          <button type="submit" className={coralButton}>
            Add
          </button>
        </div>
        {!always && (
          <div role="radiogroup" aria-label={`Kind of item for ${title}`} className="mt-2 flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <Chip key={k.id} selected={kind === k.id} onClick={() => setKind(k.id)}>
                {k.label}
              </Chip>
            ))}
          </div>
        )}
        {error && (
          <p role="alert" className="mt-1 text-small font-bold">
            {error}
          </p>
        )}
      </form>
    </section>
  )
}

export function MyLists({ lists, onChange, newId }: { lists: StartingLists; onChange: (l: StartingLists) => void; newId: () => string }) {
  const [activityName, setActivityName] = useState('')
  const [activityError, setActivityError] = useState<string>()
  const [deleting, setDeleting] = useState<{ id: string; name: string }>()

  const apply = (r: Result) => {
    if (!r.error) onChange(r.lists)
    return r.error
  }

  function addNew(e: FormEvent) {
    e.preventDefault()
    const err = apply(addActivity(lists, activityName, newId()))
    setActivityError(err)
    if (!err) setActivityName('')
  }

  return (
    <>
      <AppHeader
        back={{ label: 'My trips', href: '#/' }}
        title={
          <div>
            <h1 className="font-heading text-title leading-none font-bold tracking-[0.02em] uppercase">My lists</h1>
            <p className="mt-1 text-small">Changes here go on new trips and new copies. Trips you've started stay as they are.</p>
          </div>
        }
      />
      <main className="flex flex-col gap-section py-section pb-10 lg:max-w-2xl">
        {FIXED_LISTS.map((l) => (
          <ListSection key={l.id} id={l.id} title={l.name} lists={lists} onChange={apply} />
        ))}
        {lists.activities.map((a) => (
          <ListSection
            key={a.id}
            id={`activity:${a.id}`}
            title={a.name}
            lists={lists}
            onChange={apply}
            activity={a.id}
            onDeleteActivity={() => setDeleting({ id: a.id, name: a.name })}
          />
        ))}

        <form onSubmit={addNew} className="border-t-4 border-line pt-section">
          <label className="font-heading text-category font-bold tracking-[0.02em] uppercase" htmlFor="new-activity">
            Add an activity
          </label>
          <div className="mt-item flex gap-item">
            <input
              id="new-activity"
              value={activityName}
              maxLength={MAX_ITEM_NAME}
              placeholder="Skiing"
              onChange={(e) => {
                setActivityName(e.target.value)
                setActivityError(undefined)
              }}
              className={field}
            />
            <button type="submit" className={coralButton}>
              Add
            </button>
          </div>
          {activityError && (
            <p role="alert" className="mt-1 text-small font-bold">
              {activityError}
            </p>
          )}
        </form>
      </main>

      {deleting && (
        <Confirm
          title="Delete this activity?"
          detail={`${deleting.name} won't be a choice on new trips. Trips you've started keep its items.`}
          confirmLabel="Delete"
          cancelLabel="Keep it"
          onConfirm={() => {
            onChange(deleteActivity(lists, deleting.id))
            setDeleting(undefined)
          }}
          onCancel={() => setDeleting(undefined)}
        />
      )}
    </>
  )
}
