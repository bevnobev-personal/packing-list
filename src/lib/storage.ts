import { BUILT_IN_LISTS } from './builtInLists'
import type { StartingLists, Trip } from './packing'

// Everything is kept in this browser, on this device.
export const STORAGE_KEY = 'packing-list'

export interface AppData {
  version: 1
  startingLists: StartingLists
  trips: Trip[]
}

type Store = Pick<Storage, 'getItem' | 'setItem'>

function fresh(): AppData {
  return { version: 1, startingLists: structuredClone(BUILT_IN_LISTS), trips: [] }
}

/** Reads saved data. The first time, My starting lists start as a copy of the built-in lists. */
export function loadData(store: Store = localStorage): AppData {
  try {
    const raw = store.getItem(STORAGE_KEY)
    if (raw) {
      const data = JSON.parse(raw) as AppData
      if (data && data.version === 1 && data.startingLists && Array.isArray(data.trips)) return data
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
