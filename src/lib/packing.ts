import { BUILT_IN_CLOTHES, BUILT_IN_SHOES } from './builtInLists'

// The list builder: turns a trip's answers into its packing list.

export type Weather = 'cold' | 'warm' | 'hot'
export type GettingThere = 'flying' | 'driving'
export type GettingAround = 'walking' | 'driving'

export interface Activity {
  id: string
  name: string
  items: string[]
}

export interface StartingLists {
  always: string[]
  cold: string[]
  warm: string[]
  hot: string[]
  flying: string[]
  drivingThere: string[]
  walking: string[]
  drivingAround: string[]
  activities: Activity[]
  kinds?: Record<string, ItemKind> // clothes / accessories / shoes for items I added on My lists, by item key
}

export interface Answers {
  day: Weather
  night: Weather
  there: GettingThere
  around: GettingAround[]
  activities: string[] // activity ids, in the order picked
}

export interface TripItem {
  key: string
  name: string
  category: string
  kind?: ItemKind // older saved items don't have one; worked out from the name
  from?: string // the category that added it (shoes sit under Shoes but come from Hot, Hiking...)
  packed: boolean
}

export type ItemKind = 'clothes' | 'accessories' | 'shoes'

export interface Trip {
  id: string
  name: string
  leave: string // YYYY-MM-DD
  back: string // YYYY-MM-DD
  answers: Answers
  items: TripItem[]
  removed?: string[] // keys of list items I took off this trip; they stay off
}

export const WEATHER_NAMES: Record<Weather, string> = { cold: 'Cold', warm: 'Warm', hot: 'Hot' }
export const THERE_NAMES: Record<GettingThere, string> = { flying: 'Flying', driving: 'Driving there' }
export const AROUND_NAMES: Record<GettingAround, string> = { walking: 'Walking a lot', driving: 'Driving around' }
export const AROUND_ORDER: GettingAround[] = ['walking', 'driving']

/** Getting around used to be one answer; trips saved before then hold a single word. */
export function aroundList(v: unknown): GettingAround[] {
  const list = Array.isArray(v) ? v : typeof v === 'string' ? [v] : []
  return AROUND_ORDER.filter((a) => list.includes(a))
}

/** Turns one Getting around answer on or off, keeping at least one picked. */
export function toggleAround(current: GettingAround[], a: GettingAround): GettingAround[] {
  const next = current.includes(a) ? current.filter((x) => x !== a) : [...current, a]
  return next.length ? AROUND_ORDER.filter((x) => next.includes(x)) : current
}

/** Same item, however it's written ("Body sunscreen" and "body sunscreen "). */
export function itemKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

/** The categories a trip's answers add, in list order: Always, weather, getting there, getting around, activities. */
export function categoriesFor(answers: Answers, lists: StartingLists): { name: string; items: string[] }[] {
  const cats: { name: string; items: string[] }[] = [{ name: 'Always', items: lists.always }]
  const weathers = answers.day === answers.night ? [answers.day] : [answers.day, answers.night]
  for (const w of weathers) cats.push({ name: WEATHER_NAMES[w], items: lists[w] })
  cats.push({
    name: THERE_NAMES[answers.there],
    items: answers.there === 'flying' ? lists.flying : lists.drivingThere,
  })
  for (const a of AROUND_ORDER) {
    if (answers.around.includes(a)) cats.push({ name: AROUND_NAMES[a], items: a === 'walking' ? lists.walking : lists.drivingAround })
  }
  for (const id of answers.activities) {
    const a = lists.activities.find((x) => x.id === id)
    if (a) cats.push({ name: a.name, items: a.items })
  }
  return cats
}

/** Builds a fresh, unpacked list. Each item sits in the first category that added it. */
export function buildList(answers: Answers, lists: StartingLists): TripItem[] {
  const seen = new Set<string>()
  const items: TripItem[] = []
  for (const cat of categoriesFor(answers, lists)) {
    for (const raw of cat.items) {
      const name = raw.trim()
      const key = itemKey(name)
      if (!key || seen.has(key)) continue
      seen.add(key)
      const kind = lists.kinds?.[key] ?? itemKind(name)
      items.push({ key, name, category: kind === 'shoes' ? SHOES_CATEGORY : cat.name, kind, from: cat.name, packed: false })
    }
  }
  return items
}

/** Items on the list that aren't packed yet. */
export function stillToPack(items: TripItem[]): number {
  return items.filter((i) => !i.packed).length
}

/** Days from the date I leave to the date I come back, both counted. May 3 to May 7 is 5 days. */
export function tripDays(leave: string, back: string): number {
  const a = Date.parse(leave + 'T00:00:00Z')
  const b = Date.parse(back + 'T00:00:00Z')
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return 0
  return Math.round((b - a) / 86_400_000) + 1
}

/** Groups a trip's items by category, keeping list order. */
export function groupByCategory(items: TripItem[]): { name: string; items: TripItem[] }[] {
  const groups: { name: string; items: TripItem[] }[] = []
  for (const item of items) {
    let g = groups.find((x) => x.name === item.category)
    if (!g) groups.push((g = { name: item.category, items: [] }))
    g.items.push(item)
  }
  return groups
}

export function setPacked(trip: Trip, key: string, packed: boolean): Trip {
  return { ...trip, items: trip.items.map((i) => (i.key === key ? { ...i, packed } : i)) }
}

const CLOTHES = new Set(BUILT_IN_CLOTHES.map(itemKey))
const SHOES = new Set(BUILT_IN_SHOES.map(itemKey))

/** Clothes, shoes, or (anything else) an accessory. */
export function itemKind(name: string): ItemKind {
  const k = itemKey(name)
  return CLOTHES.has(k) ? 'clothes' : SHOES.has(k) ? 'shoes' : 'accessories'
}

export interface CategoryParts {
  clothes: TripItem[]
  accessories: TripItem[]
  shoes: TripItem[]
  /** Only non-weather categories with clothes are split into Clothes and Accessories. */
  split: boolean
}

/** Splits one category's items into Clothes, Accessories and shoes, keeping list order. */
const WEATHER_CATEGORIES = new Set(Object.values(WEATHER_NAMES))

/** Weather categories (Cold, Warm, Hot) stay one plain list; others with clothes split. */
export function splitCategory(items: TripItem[], category?: string): CategoryParts {
  const of = (kind: ItemKind) => items.filter((i) => (i.kind ?? itemKind(i.name)) === kind)
  const clothes = of('clothes')
  return { clothes, accessories: of('accessories'), shoes: of('shoes'), split: clothes.length > 0 && !(category && WEATHER_CATEGORIES.has(category)) }
}

export const ALWAYS_CATEGORY = 'Always'
export const SHOES_CATEGORY = 'Shoes'
export const EXTRA_OUTFITS = 'Extra outfits'
export const EXTRAS = 'Extras'
export const outfitDayName = (n: number) => `Outfit day ${n}`

/** The day I leave is a travel day, so outfit days start the day after I arrive. May 3 to May 7: 4 outfit days. */
export function outfitDays(leave: string, back: string): number {
  return Math.max(tripDays(leave, back) - 1, 1)
}
const OUTFIT_DAY = /^Outfit day \d+$/

export type GroupKind = 'always' | 'outfit' | 'shoes' | 'list' | 'extras'
export interface BoardGroup {
  name: string
  kind: GroupKind
  items: TripItem[]
}

/** Where an item shows on the board. Shoes from weather and activities sit together under Shoes. */
function boardCategory(item: TripItem): string {
  const typed = OUTFIT_DAY.test(item.category) || item.category === EXTRA_OUTFITS || item.category === EXTRAS
  if (!typed && item.category !== ALWAYS_CATEGORY && (item.kind ?? itemKind(item.name)) === 'shoes') return SHOES_CATEGORY
  return item.category
}

/**
 * The Packing board's categories, in order: Always, Outfit day 1..N (one per day), Extra outfits,
 * Shoes, the rest (as the list builder added them), Extras last. Outfit groups and Extras show even when empty.
 */
export function boardGroups(trip: Trip): BoardGroup[] {
  const by = new Map<string, TripItem[]>()
  const restOrder: string[] = []
  for (const item of trip.items) {
    const c = boardCategory(item)
    if (!by.has(c)) {
      by.set(c, [])
      if (c !== ALWAYS_CATEGORY && c !== SHOES_CATEGORY && c !== EXTRA_OUTFITS && c !== EXTRAS && !OUTFIT_DAY.test(c)) restOrder.push(c)
    }
    by.get(c)!.push(item)
  }
  const groups: BoardGroup[] = []
  const add = (name: string, kind: GroupKind, always = false) => {
    const items = by.get(name) ?? []
    if (always || items.length) groups.push({ name, kind, items })
  }
  add(ALWAYS_CATEGORY, 'always')
  const days = outfitDays(trip.leave, trip.back)
  for (let n = 1; n <= days; n++) add(outfitDayName(n), 'outfit', true)
  // outfit days past the trip's length (only if dates were shortened outside the app) still show
  for (const c of by.keys()) if (OUTFIT_DAY.test(c) && Number(c.slice(11)) > days) add(c, 'outfit')
  add(EXTRA_OUTFITS, 'outfit', true)
  add(SHOES_CATEGORY, 'shoes')
  for (const c of restOrder) add(c, 'list')
  add(EXTRAS, 'extras', true)
  return groups
}

export const MAX_ITEM_NAME = 60

/**
 * Adds something I typed to an outfit day, Extra outfits or Extras. Returns the trip unchanged with an
 * error when the name is empty, or (for Extras) when it's already on this trip's list.
 */
export function addTypedItem(trip: Trip, category: string, raw: string, id: string): { trip: Trip; error?: string } {
  const name = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_ITEM_NAME)
  if (!name) return { trip, error: 'Type an item first.' }
  if (category === EXTRAS) {
    const same = trip.items.find((i) => itemKey(i.name) === itemKey(name) && !OUTFIT_DAY.test(i.category) && i.category !== EXTRA_OUTFITS)
    if (same) return { trip, error: `${same.name} is already on the list, under ${boardCategory(same)}.` }
  }
  const kind: ItemKind = category === EXTRAS ? itemKind(name) : 'clothes'
  const item: TripItem = { key: `typed:${id}`, name, category, kind, packed: false }
  return { trip: { ...trip, items: [...trip.items, item] } }
}

/** Takes an item off this trip only. Always items can't be removed. */
export function removeItem(trip: Trip, key: string): Trip {
  const item = trip.items.find((i) => i.key === key)
  if (!item || item.category === ALWAYS_CATEGORY) return trip
  const typed = key.startsWith('typed:')
  return {
    ...trip,
    items: trip.items.filter((i) => i.key !== key),
    removed: typed ? trip.removed : [...new Set([...(trip.removed ?? []), key])],
  }
}

export interface TripDetails {
  name: string
  leave: string
  back: string
  answers: Answers
}

const isTyped = (i: TripItem) => i.key.startsWith('typed:')

/**
 * Changes a trip's name, dates and answers. New answers add their items unpacked; removed answers take
 * their items off, packed or not; everything else stays as it was. Items I removed stay off. Shortening the
 * trip moves the clothes from outfit days that go away into Extra outfits.
 */
export function changeTrip(trip: Trip, next: TripDetails, lists: StartingLists, fromMyLists = false): Trip {
  const removed = new Set(trip.removed ?? [])
  const cats = categoriesFor(next.answers, lists).map((c) => c.name)
  // categories My lists can still make; an item from one that's gone (an activity I deleted or renamed) stays
  const known = new Set([
    ALWAYS_CATEGORY,
    ...Object.values(WEATHER_NAMES),
    ...Object.values(THERE_NAMES),
    ...Object.values(AROUND_NAMES),
    ...lists.activities.map((a) => a.name),
  ])
  const built = buildList(next.answers, lists).filter((i) => !removed.has(i.key))
  const builtKeys = new Set(built.map((i) => i.key))

  const kept: TripItem[] = []
  for (const item of trip.items) {
    if (isTyped(item)) continue
    const source = item.from ?? item.category
    const orphan = !known.has(source) && source !== SHOES_CATEGORY
    if (item.category === ALWAYS_CATEGORY || cats.includes(source) || builtKeys.has(item.key) || orphan) {
      const fresh = built.find((b) => b.key === item.key)
      // an item that now comes from a different category moves there, keeping its tick
      kept.push(cats.includes(source) || orphan || !fresh ? item : { ...fresh, packed: item.packed })
    }
  }
  const have = new Set(kept.map((i) => i.key))
  // Only answers I just added bring items from My lists; categories already on the trip keep what they had
  // (edits to My lists only reach new trips and new copies).
  const before = new Set(categoriesFor(trip.answers, lists).map((c) => c.name))
  const added = built.filter((b) => !have.has(b.key) && (fromMyLists || !before.has(b.from ?? b.category)))
  const listItems = [...kept, ...added]
  // order by the categories as answered (stable, so items keep their order within a category)
  const rank = (i: TripItem) => {
    const n = cats.indexOf(i.category === ALWAYS_CATEGORY ? ALWAYS_CATEGORY : (i.from ?? i.category))
    return n === -1 ? cats.length : n
  }
  listItems.sort((a, b) => rank(a) - rank(b))

  const days = outfitDays(next.leave, next.back)
  const typed = trip.items.filter(isTyped).map((i) => {
    const m = /^Outfit day (\d+)$/.exec(i.category)
    return m && Number(m[1]) > days ? { ...i, category: EXTRA_OUTFITS } : i
  })

  return { ...trip, name: next.name, leave: next.leave, back: next.back, answers: next.answers, items: [...listItems, ...typed] }
}

/** A copy starts fresh: same answers and items (outfits and Extras too), everything unpacked. */
export function copyTrip(trip: Trip, id: string, next: TripDetails, lists: StartingLists): Trip {
  const fresh: Trip = {
    ...structuredClone(trip),
    id,
    items: trip.items.map((i) => ({ ...i, packed: false })),
  }
  return changeTrip(fresh, next, lists, true)
}

export function deleteTrip(trips: Trip[], id: string): Trip[] {
  return trips.filter((t) => t.id !== id)
}
