import { describe, expect, it } from 'vitest'
import { BUILT_IN_LISTS } from './builtInLists'
import { addActivity, addListItem, deleteActivity, kindOf, listItems, removeListItem, renameActivity, renameListItem } from './myLists'
import { boardGroups, buildList, changeTrip, copyTrip, removeItem, setPacked, type Answers, type StartingLists, type Trip } from './packing'
import { STORAGE_KEY, loadData, saveData } from './storage'

const answers = (over: Partial<Answers> = {}): Answers => ({ day: 'cold', night: 'cold', there: 'flying', around: ['walking'], activities: [], ...over })
const fresh = (): StartingLists => structuredClone(BUILT_IN_LISTS)
const ok = (r: { lists: StartingLists; error?: string }) => {
  expect(r.error).toBeUndefined()
  return r.lists
}
const trip = (lists: StartingLists, a = answers(), id = 't'): Trip => ({ id, name: 'Nashville', leave: '2027-03-01', back: '2027-03-03', answers: a, items: buildList(a, lists) })
const names = (t: Trip) => t.items.map((i) => i.name)

describe('Editing My lists only affects new trips and new copies', () => {
  it('rain jacket added to Cold is on the next cold trip, not on the half-packed one', () => {
    const before = fresh()
    const half = setPacked(trip(before), 'warm coat', true)
    const after = ok(addListItem(before, 'cold', 'Rain jacket', 'clothes'))
    expect(names(half)).not.toContain('Rain jacket')
    expect(names(trip(after, answers(), 'new'))).toContain('Rain jacket')
    expect(names(copyTrip(half, 'c', { name: 'Copy', leave: half.leave, back: half.back, answers: half.answers }, after))).toContain('Rain jacket')
  })
  it('removing or renaming on My lists leaves started trips alone', () => {
    const before = fresh()
    const t = trip(before)
    let after = removeListItem(before, 'cold', 0)
    after = ok(renameListItem(after, 'cold', 0, 'Wool sweater'))
    expect(names(t)).toEqual(expect.arrayContaining(['Warm coat', 'Sweater']))
    expect(names(trip(after, answers(), 'n'))).toContain('Wool sweater')
    expect(names(trip(after, answers(), 'n'))).not.toContain('Warm coat')
  })
  it('changing a started trip after deleting its activity keeps that activity’s items', () => {
    const before = fresh()
    const a = answers({ activities: ['business-meetings'] })
    const t = setPacked(trip(before, a), 'laptop', true)
    const after = deleteActivity(before, 'business-meetings')
    const changed = changeTrip(t, { name: t.name, leave: t.leave, back: t.back, answers: { ...a, activities: ['hiking'] } }, after)
    expect(changed.items.find((i) => i.name === 'Laptop')?.packed).toBe(true)
    expect(names(changed)).toContain('Daypack')
  })
})

describe('My own activity', () => {
  it('skiing with its own items is a choice on new trips and adds its items', () => {
    let l = ok(addActivity(fresh(), 'Skiing', 'x'))
    const ski = l.activities.at(-1)!
    expect(ski.name).toBe('Skiing')
    l = ok(addListItem(l, `activity:${ski.id}`, 'Ski goggles', 'accessories'))
    l = ok(addListItem(l, `activity:${ski.id}`, 'Ski socks', 'clothes'))
    const t = trip(l, answers({ activities: [ski.id] }))
    expect(boardGroups(t).find((g) => g.name === 'Skiing')?.items.map((i) => i.name)).toEqual(['Ski goggles', 'Ski socks'])
  })
  it('an activity needs a name that no other list has', () => {
    expect(addActivity(fresh(), '  ', 'x').error).toBeTruthy()
    expect(addActivity(fresh(), 'beach', 'x').error).toMatch(/already a list called/)
    expect(addActivity(fresh(), 'Cold', 'x').error).toBeTruthy()
    expect(addActivity(fresh(), 'Shoes', 'x').error).toBeTruthy()
    expect(addActivity(fresh(), 'Outfit day 2', 'x').error).toBeTruthy()
  })
})

describe('Built-in activities can be renamed or deleted; the always list cannot be deleted', () => {
  it('renames Nice dinners to Fancy dinners, keeping its items', () => {
    const l = ok(renameActivity(fresh(), 'nice-dinners', 'Fancy dinners'))
    const a = l.activities.find((x) => x.id === 'nice-dinners')!
    expect(a.name).toBe('Fancy dinners')
    expect(a.items).toEqual(BUILT_IN_LISTS.activities.find((x) => x.id === 'nice-dinners')!.items)
  })
  it('renaming to its own name is fine; to another activity’s name is not', () => {
    expect(renameActivity(fresh(), 'beach', 'Beach').error).toBeUndefined()
    expect(renameActivity(fresh(), 'beach', 'Hiking').error).toBeTruthy()
  })
  it('deletes Business meetings', () => {
    const l = deleteActivity(fresh(), 'business-meetings')
    expect(l.activities.map((a) => a.id)).not.toContain('business-meetings')
  })
  it('the always list is still there with nothing on it, and can be added to', () => {
    let l = fresh()
    while (l.always.length) l = removeListItem(l, 'always', 0)
    expect(l.always).toEqual([])
    l = ok(addListItem(l, 'always', 'Glasses', 'accessories'))
    expect(trip(l).items.filter((i) => i.category === 'Always').map((i) => i.name)).toEqual(['Glasses'])
  })
})

describe('Removing an item from a trip leaves it on its starting list', () => {
  it('Warm coat removed from Nashville is still on Cold', () => {
    const l = fresh()
    removeItem(trip(l), 'warm coat')
    expect(listItems(l, 'cold')).toContain('Warm coat')
  })
})

describe('A new item on My lists is marked clothes, accessory or shoes', () => {
  it('snow boots marked shoes go under Shoes; rain jacket marked clothes stays under Cold', () => {
    let l = ok(addListItem(fresh(), 'cold', 'Snow boots', 'shoes'))
    l = ok(addListItem(l, 'cold', 'Rain jacket', 'clothes'))
    const t = trip(l)
    expect(boardGroups(t).find((g) => g.name === 'Shoes')?.items.map((i) => i.name)).toContain('Snow boots')
    expect(t.items.find((i) => i.name === 'Rain jacket')).toEqual(expect.objectContaining({ category: 'Cold', kind: 'clothes' }))
  })
  it('renaming keeps the kind', () => {
    let l = ok(addListItem(fresh(), 'cold', 'Snow boots', 'shoes'))
    l = ok(renameListItem(l, 'cold', listItems(l, 'cold').indexOf('Snow boots'), 'Winter boots'))
    expect(kindOf(l, 'Winter boots')).toBe('shoes')
  })
  it('built-in items keep their kind without being marked', () => {
    expect(kindOf(fresh(), 'Warm coat')).toBe('clothes')
    expect(kindOf(fresh(), 'Hiking boots')).toBe('shoes')
  })
  it('no item twice on one list, however it is written; empty adds nothing', () => {
    expect(addListItem(fresh(), 'cold', ' warm COAT ', 'clothes').error).toMatch(/already on this list/)
    expect(addListItem(fresh(), 'cold', '   ', 'clothes').error).toBeTruthy()
    expect(renameListItem(fresh(), 'cold', 1, 'warm coat').error).toBeTruthy()
  })
})

describe('My lists are saved', () => {
  it('edits are still there after a reload and are not swapped back for the built-in lists', () => {
    const m = new Map<string, string>()
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
    const data = loadData(store)
    let l = ok(addListItem(data.startingLists, 'cold', 'Rain jacket', 'clothes'))
    l = ok(addActivity(l, 'Skiing', 'x'))
    saveData({ ...data, startingLists: l }, store)
    const back = loadData(store)
    expect(back.startingLists.cold).toContain('Rain jacket')
    expect(back.startingLists.activities.map((a) => a.name)).toContain('Skiing')
    expect(back.startingLists.kinds?.['rain jacket']).toBe('clothes')
    expect(JSON.parse(m.get(STORAGE_KEY)!).startingLists.cold).toContain('Rain jacket')
  })
})

describe('Changing a started trip does not pull in My lists edits', () => {
  it('rain jacket added to Cold does not appear when I change the cold trip to a warm day', () => {
    const before = fresh()
    const t = trip(before)
    const after = ok(addListItem(before, 'cold', 'Rain jacket', 'clothes'))
    const changed = changeTrip(t, { name: t.name, leave: t.leave, back: t.back, answers: { ...t.answers, day: 'warm' } }, after)
    expect(names(changed)).not.toContain('Rain jacket')
    expect(names(changed)).toContain('Light jacket')
  })
  it('a newly picked answer brings its items from My lists as they are now', () => {
    const before = fresh()
    const t = trip(before)
    const after = ok(addListItem(before, 'hot', 'Fan', 'accessories'))
    const changed = changeTrip(t, { name: t.name, leave: t.leave, back: t.back, answers: { ...t.answers, day: 'hot' } }, after)
    expect(names(changed)).toContain('Fan')
  })
  it('the clash message names the existing list', () => {
    expect(addActivity(fresh(), 'cold', 'x').error).toBe("There's already a list called Cold.")
  })
})
