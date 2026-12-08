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
}

export interface Answers {
  day: Weather
  night: Weather
  there: GettingThere
  around: GettingAround
  activities: string[] // activity ids, in the order picked
}

export interface TripItem {
  key: string
  name: string
  category: string
  kind?: ItemKind // older saved items don't have one; worked out from the name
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
}

export const WEATHER_NAMES: Record<Weather, string> = { cold: 'Cold', warm: 'Warm', hot: 'Hot' }
export const THERE_NAMES: Record<GettingThere, string> = { flying: 'Flying', driving: 'Driving there' }
export const AROUND_NAMES: Record<GettingAround, string> = { walking: 'Walking a lot', driving: 'Driving around' }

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
  cats.push({
    name: AROUND_NAMES[answers.around],
    items: answers.around === 'walking' ? lists.walking : lists.drivingAround,
  })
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
      items.push({ key, name, category: cat.name, kind: itemKind(name), packed: false })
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
  /** Only categories with clothes are split into Clothes and Accessories. */
  split: boolean
}

/** Splits one category's items into Clothes, Accessories and shoes, keeping list order. */
export function splitCategory(items: TripItem[]): CategoryParts {
  const of = (kind: ItemKind) => items.filter((i) => (i.kind ?? itemKind(i.name)) === kind)
  const clothes = of('clothes')
  return { clothes, accessories: of('accessories'), shoes: of('shoes'), split: clothes.length > 0 }
}
