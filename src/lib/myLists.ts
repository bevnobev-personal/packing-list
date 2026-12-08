// My lists: editing my starting lists. Changes only affect new trips and new copies.
import {
  AROUND_NAMES,
  EXTRAS,
  EXTRA_OUTFITS,
  MAX_ITEM_NAME,
  SHOES_CATEGORY,
  THERE_NAMES,
  WEATHER_NAMES,
  itemKey,
  itemKind,
  type ItemKind,
  type StartingLists,
} from './packing'

/** The fixed starting lists, in the order My lists shows them. The always list can't be deleted. */
export const FIXED_LISTS = [
  { id: 'always', name: 'Always' },
  { id: 'cold', name: WEATHER_NAMES.cold },
  { id: 'warm', name: WEATHER_NAMES.warm },
  { id: 'hot', name: WEATHER_NAMES.hot },
  { id: 'flying', name: THERE_NAMES.flying },
  { id: 'drivingThere', name: THERE_NAMES.driving },
  { id: 'walking', name: AROUND_NAMES.walking },
  { id: 'drivingAround', name: AROUND_NAMES.driving },
] as const

type FixedId = (typeof FIXED_LISTS)[number]['id']
/** A fixed list ("cold") or an activity ("activity:beach"). */
export type ListId = FixedId | `activity:${string}`

export interface Result {
  lists: StartingLists
  error?: string
}

const clean = (raw: string) => raw.trim().replace(/\s+/g, ' ').slice(0, MAX_ITEM_NAME)

export function listItems(lists: StartingLists, id: ListId): string[] {
  if (id.startsWith('activity:')) return lists.activities.find((a) => `activity:${a.id}` === id)?.items ?? []
  return lists[id as FixedId]
}

function withItems(lists: StartingLists, id: ListId, items: string[]): StartingLists {
  if (id.startsWith('activity:')) {
    return { ...lists, activities: lists.activities.map((a) => (`activity:${a.id}` === id ? { ...a, items } : a)) }
  }
  return { ...lists, [id]: items }
}

/** Clothes, accessories or shoes: what I picked, or (for built-in items) worked out from the name. */
export function kindOf(lists: StartingLists, name: string): ItemKind {
  return lists.kinds?.[itemKey(name)] ?? itemKind(name)
}

function withKind(lists: StartingLists, name: string, kind: ItemKind): StartingLists {
  return { ...lists, kinds: { ...lists.kinds, [itemKey(name)]: kind } }
}

export function addListItem(lists: StartingLists, id: ListId, raw: string, kind: ItemKind): Result {
  const name = clean(raw)
  if (!name) return { lists, error: 'Type an item first.' }
  const items = listItems(lists, id)
  if (items.some((i) => itemKey(i) === itemKey(name))) return { lists, error: `${name} is already on this list.` }
  return { lists: withKind(withItems(lists, id, [...items, name]), name, kind) }
}

export function renameListItem(lists: StartingLists, id: ListId, index: number, raw: string): Result {
  const name = clean(raw)
  const items = listItems(lists, id)
  const old = items[index]
  if (old === undefined) return { lists }
  if (!name) return { lists, error: 'Type a new name.' }
  if (items.some((i, n) => n !== index && itemKey(i) === itemKey(name))) return { lists, error: `${name} is already on this list.` }
  const next = withItems(lists, id, items.map((i, n) => (n === index ? name : i)))
  // the renamed item keeps its kind
  return { lists: withKind(next, name, kindOf(lists, old)) }
}

export function removeListItem(lists: StartingLists, id: ListId, index: number): StartingLists {
  return withItems(lists, id, listItems(lists, id).filter((_, n) => n !== index))
}

function checkActivityName(lists: StartingLists, name: string, exceptId?: string) {
  if (!name) return 'Give the activity a name.'
  if (/^outfit day \d+$/i.test(name)) return `There's already a list called ${name}.`
  const taken = [...FIXED_LISTS.map((l) => l.name), SHOES_CATEGORY, EXTRAS, EXTRA_OUTFITS, ...lists.activities.filter((a) => a.id !== exceptId).map((a) => a.name)]
  const same = taken.find((t) => itemKey(t) === itemKey(name))
  if (same) return `There's already a list called ${same}.`
  return undefined
}

export function addActivity(lists: StartingLists, raw: string, id: string): Result {
  const name = clean(raw)
  const error = checkActivityName(lists, name)
  if (error) return { lists, error }
  return { lists: { ...lists, activities: [...lists.activities, { id: `mine-${id}`, name, items: [] }] } }
}

export function renameActivity(lists: StartingLists, id: string, raw: string): Result {
  const name = clean(raw)
  const error = checkActivityName(lists, name, id)
  if (error) return { lists, error }
  return { lists: { ...lists, activities: lists.activities.map((a) => (a.id === id ? { ...a, name } : a)) } }
}

export function deleteActivity(lists: StartingLists, id: string): StartingLists {
  return { ...lists, activities: lists.activities.filter((a) => a.id !== id) }
}
