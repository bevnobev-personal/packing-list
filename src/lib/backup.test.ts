import { describe, expect, it } from 'vitest'
import { addActivity, addListItem } from './myLists'
import { addTypedItem, buildList, removeItem, setPacked, type Answers, type Trip } from './packing'
import { STORAGE_KEY, backupFileName, loadData, makeBackup, readBackup, saveData, type AppData } from './storage'

const answers: Answers = { day: 'hot', night: 'cold', there: 'flying', around: ['walking'], activities: ['beach'] }
function memoryStore() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }
}
function laptopData(): AppData {
  const base = loadData(memoryStore())
  let lists = addListItem(base.startingLists, 'cold', 'Rain jacket', 'clothes').lists
  lists = addActivity(lists, 'Skiing', 'x').lists
  let t: Trip = { id: 'n', name: 'Nashville', leave: '2027-03-01', back: '2027-03-03', answers, items: buildList(answers, lists) }
  t = setPacked(t, 'glasses', true)
  t = addTypedItem(t, 'Outfit day 1', 'jeans', 'a').trip
  t = addTypedItem(t, 'Extras', 'wedding gift', 'b').trip
  t = removeItem(t, 'flip-flops')
  return { ...base, startingLists: lists, trips: [t] }
}

describe('The backup file holds everything', () => {
  it('starting lists, my activities, all trips and what is packed come back exactly', () => {
    const laptop = laptopData()
    const r = readBackup(makeBackup(laptop))
    if ('error' in r) throw new Error(r.error)
    expect(r.data).toEqual(laptop)
    expect(r.data.startingLists.cold).toContain('Rain jacket')
    expect(r.data.startingLists.activities.map((a) => a.name)).toContain('Skiing')
    const t = r.data.trips[0]
    expect(t.items.find((i) => i.key === 'glasses')?.packed).toBe(true)
    expect(t.items.map((i) => i.name)).toEqual(expect.arrayContaining(['jeans', 'wedding gift']))
    expect(t.removed).toEqual(['flip-flops'])
  })
  it('is named with the date: packing-list-backup-2026-12-08.json', () => {
    expect(backupFileName(new Date(2026, 11, 8))).toBe('packing-list-backup-2026-12-08.json')
  })
})

describe('Opening a backup replaces everything, only after the confirm', () => {
  it('reading the file changes nothing on this device', () => {
    const store = memoryStore()
    const phone = loadData(store)
    saveData(phone, store)
    const before = store.m.get(STORAGE_KEY)
    const r = readBackup(makeBackup(laptopData()))
    expect('data' in r).toBe(true)
    expect(store.m.get(STORAGE_KEY)).toBe(before)
  })
  it('once saved, the phone has the laptop’s trips and lists after a reload; its own are gone', () => {
    const store = memoryStore()
    const phone = loadData(store)
    const phoneTrip: Trip = { id: 'p', name: 'Phone trip', leave: '2027-01-01', back: '2027-01-02', answers, items: [] }
    saveData({ ...phone, trips: [phoneTrip] }, store)
    const r = readBackup(makeBackup(laptopData()))
    if ('error' in r) throw new Error(r.error)
    saveData(r.data, store)
    const reloaded = loadData(store)
    expect(reloaded.trips.map((t) => t.name)).toEqual(['Nashville'])
    expect(reloaded.startingLists.cold).toContain('Rain jacket')
  })
  it('a trip deleted after the backup comes back', () => {
    const laptop = laptopData()
    const file = makeBackup(laptop)
    const afterDelete = { ...laptop, trips: [] }
    expect(afterDelete.trips).toHaveLength(0)
    const r = readBackup(file)
    if ('error' in r) throw new Error(r.error)
    expect(r.data.trips.map((t) => t.name)).toEqual(['Nashville'])
  })
})

describe('A file that is not a backup is refused', () => {
  it.each([
    ['not JSON', 'hello'],
    ['empty', ''],
    ['another app', JSON.stringify({ app: 'other', data: {} })],
    ['missing trips', JSON.stringify({ app: 'packing-list', data: { version: 1, startingLists: { always: [], activities: [] } } })],
    ['broken trip', JSON.stringify({ app: 'packing-list', data: { version: 1, startingLists: { always: [], activities: [] }, trips: [{ id: 1 }] } })],
  ])('%s', (_, text) => {
    expect(readBackup(text)).toEqual({ error: "That file isn't a Packing list backup." })
  })
  it('an older backup gets the same one-time fixes as saved data (no boarding pass)', () => {
    const old = laptopData()
    old.tripFixesVersion = 0
    old.trips[0].items.push({ key: 'boarding pass', name: 'Boarding pass', category: 'Flying', packed: false })
    const r = readBackup(makeBackup(old))
    if ('error' in r) throw new Error(r.error)
    expect(r.data.trips[0].items.some((i) => i.key === 'boarding pass')).toBe(false)
  })
})

describe('Damaged or older backups', () => {
  const broken = (change: (d: AppData) => void) => {
    const d = laptopData()
    change(d)
    return readBackup(makeBackup(d))
  }
  it.each([
    ['a trip with no dates', (d: AppData) => { (d.trips[0] as Partial<Trip>).leave = undefined }],
    ['a trip with a made-up date', (d: AppData) => { d.trips[0].back = 'garbage' }],
    ['an item with no name', (d: AppData) => { d.trips[0].items[0].name = '' }],
    ['a trip with no answers', (d: AppData) => { (d.trips[0] as Partial<Trip>).answers = undefined }],
    ['a starting list that is not a list', (d: AppData) => { (d.startingLists as unknown as Record<string, unknown>).cold = 'x' }],
  ])('%s is refused, so nothing on this device changes', (_, change) => {
    expect(broken(change)).toEqual({ error: "That file isn't a Packing list backup." })
  })
  it('a backup saved before a built-in list update keeps its My lists edits', () => {
    const d = laptopData()
    d.builtInListsVersion = 1
    const r = readBackup(makeBackup(d))
    if ('error' in r) throw new Error(r.error)
    expect(r.data.startingLists.cold).toContain('Rain jacket')
  })
})
