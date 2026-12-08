import { BUILT_IN_LISTS } from './builtInLists'
import { ALWAYS_CATEGORY, type StartingLists, type Trip } from './packing'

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
