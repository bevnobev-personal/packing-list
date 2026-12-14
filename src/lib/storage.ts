import { BUILT_IN_LISTS } from './builtInLists'
import { ALWAYS_CATEGORY, type StartingLists, type Trip, aroundList } from './packing'

// Everything is kept in this browser, on this device.
export const STORAGE_KEY = 'packing-list'

// Built-in starting lists version. Older saved lists (from before My lists could be edited) are swapped
// for the built-in ones once. Don't bump this again: now My lists are editable, a swap would wipe my edits.
export const BUILT_IN_LISTS_VERSION = 4

// Bump when saved trips need a one-time fix (see fixTrips).
export const TRIP_FIXES_VERSION = 1

export interface AppData {
  version: 1
  builtInListsVersion?: number
  tripFixesVersion?: number
  startingLists: StartingLists
  trips: Trip[]
}

type Store = Pick<Storage, 'getItem' | 'setItem'>

function fresh(): AppData {
  return {
    version: 1,
    builtInListsVersion: BUILT_IN_LISTS_VERSION,
    tripFixesVersion: TRIP_FIXES_VERSION,
    startingLists: structuredClone(BUILT_IN_LISTS),
    trips: [],
  }
}

/** Reads saved data. The first time, My starting lists start as a copy of the built-in lists. */
export function loadData(store: Store = localStorage): AppData {
  try {
    const raw = store.getItem(STORAGE_KEY)
    if (raw) {
      const data = JSON.parse(raw) as AppData
      if (data && data.version === 1 && data.startingLists && Array.isArray(data.trips)) {
        let out = data
        if ((out.builtInListsVersion ?? 1) < BUILT_IN_LISTS_VERSION) {
          out = { ...out, builtInListsVersion: BUILT_IN_LISTS_VERSION, startingLists: structuredClone(BUILT_IN_LISTS) }
        }
        if ((out.tripFixesVersion ?? 0) < TRIP_FIXES_VERSION) {
          out = { ...out, tripFixesVersion: TRIP_FIXES_VERSION, trips: out.trips.map(fixTrip) }
        }
        if (out.trips.some((t) => !Array.isArray(t.answers.around))) {
          out = { ...out, trips: out.trips.map((t) => ({ ...t, answers: { ...t.answers, around: aroundList(t.answers.around) } })) }
        }
        if (out !== data) saveData(out, store)
        return out
      }
    }
  } catch {
    // unreadable data: start fresh below
  }
  const data = fresh()
  saveData(data, store)
  return data
}

export function saveData(data: AppData, store: Store = localStorage): void {
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // storage full or blocked: nothing more we can do here
  }
}

/** Trips sorted by the date I leave. */
export function sortedTrips(trips: Trip[]): Trip[] {
  return [...trips].sort((a, b) => a.leave.localeCompare(b.leave) || a.name.localeCompare(b.name))
}

const TO_ALWAYS = ['headphones', 'phone charger', 'jewelry']

/** One-time fix for trips saved before my list changes: no boarding pass; headphones, phone charger and jewelry under Always. */
export function fixTrip(trip: Trip): Trip {
  const items = trip.items
    .filter((i) => i.key !== 'boarding pass')
    .map((i) => (TO_ALWAYS.includes(i.key) ? { ...i, category: ALWAYS_CATEGORY } : i))
  // keep Always items together at the top, in list order
  const always = items.filter((i) => i.category === ALWAYS_CATEGORY)
  return { ...trip, items: [...always, ...items.filter((i) => i.category !== ALWAYS_CATEGORY)] }
}

// ---- Backup file: everything (starting lists, my activities, all trips and what's packed) in one file ----

const BACKUP_APP = 'packing-list'

/** The backup file's text. */
export function makeBackup(data: AppData, savedAt = new Date()): string {
  return JSON.stringify({ app: BACKUP_APP, savedAt: savedAt.toISOString(), data }, null, 2)
}

/** The backup file's name, with today's date: packing-list-backup-2026-12-08.json */
export function backupFileName(day = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `packing-list-backup-${day.getFullYear()}-${p(day.getMonth() + 1)}-${p(day.getDate())}.json`
}

const NOT_A_BACKUP = "That file isn't a Packing list backup."

const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))
const isText = (v: unknown) => typeof v === 'string'
const isList = (v: unknown) => Array.isArray(v) && v.every(isText)

/** Every part the app reads is there and the right shape, so opening it can't break the app. */
function looksLikeData(d: Partial<AppData> | undefined): d is AppData {
  if (!d || d.version !== 1 || !d.startingLists || !Array.isArray(d.trips)) return false
  const l = d.startingLists
  const fixed = [l.always, l.cold, l.warm, l.hot, l.flying, l.drivingThere, l.walking, l.drivingAround]
  if (!fixed.every(isList) || !Array.isArray(l.activities)) return false
  if (!l.activities.every((a) => a && isText(a.id) && isText(a.name) && isList(a.items))) return false
  return d.trips.every(
    (t) =>
      t &&
      isText(t.id) &&
      isText(t.name) &&
      isDate(t.leave) &&
      isDate(t.back) &&
      t.answers &&
      isText(t.answers.day) &&
      isText(t.answers.night) &&
      isText(t.answers.there) &&
      (isText(t.answers.around) || isList(t.answers.around)) &&
      isList(t.answers.activities) &&
      Array.isArray(t.items) &&
      t.items.every((i) => i && isText(i.key) && isText(i.name) && i.name.trim() !== '' && isText(i.category) && typeof i.packed === 'boolean'),
  )
}

/** Reads a backup file. Nothing on this device changes until the result is saved. */
export function readBackup(text: string): { data: AppData; savedAt?: string } | { error: string } {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { error: NOT_A_BACKUP }
  }
  const file = parsed as { app?: unknown; savedAt?: unknown; data?: Partial<AppData> }
  const d = file?.data
  if (file?.app !== BACKUP_APP || !looksLikeData(d)) return { error: NOT_A_BACKUP }
  // Run it through the same one-time trip fixes as saved data, without touching this device.
  // Its My lists are mine as they were, so they're never swapped for the built-in lists.
  const m = new Map([[STORAGE_KEY, JSON.stringify({ ...d, builtInListsVersion: BUILT_IN_LISTS_VERSION })]])
  const data = loadData({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) })
  return { data, savedAt: typeof file.savedAt === 'string' ? file.savedAt : undefined }
}
