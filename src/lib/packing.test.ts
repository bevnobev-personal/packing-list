import { describe, expect, it } from 'vitest'
import { BUILT_IN_LISTS } from './builtInLists'
import { daysLabel } from './dates'
import { addTypedItem, toggleAround, boardGroups, buildList, changeTrip, copyTrip, deleteTrip, removeItem, setPacked, splitCategory, itemKind, stillToPack, tripDays, type Answers, type Trip } from './packing'
import { STORAGE_KEY, loadData, saveData, sortedTrips } from './storage'

const lists = BUILT_IN_LISTS
const answers = (over: Partial<Answers> = {}): Answers => ({
  day: 'warm',
  night: 'warm',
  there: 'flying',
  around: ['walking'],
  activities: [],
  ...over,
})
const find = (items: ReturnType<typeof buildList>, name: string) =>
  items.filter((i) => i.name.toLowerCase() === name.toLowerCase())

function memoryStore() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }
}

describe('Always means always', () => {
  it('puts glasses on a beach trip, under Always', () => {
    const items = buildList(answers({ day: 'hot', night: 'hot', activities: ['beach'] }), lists)
    expect(find(items, 'Glasses')).toEqual([expect.objectContaining({ category: 'Always' })])
  })
  it('puts every always item first, on every trip', () => {
    const items = buildList(answers({ there: 'driving', around: ['driving'], activities: ['hiking'] }), lists)
    const first = items.slice(0, lists.always.length)
    expect(first.map((i) => i.name)).toEqual(lists.always)
    expect(first.every((i) => i.category === 'Always')).toBe(true)
  })
})

describe('No item is on the list twice', () => {
  it('hot weather and beach give body sunscreen once, under Hot', () => {
    const items = buildList(answers({ day: 'hot', night: 'hot', activities: ['beach'] }), lists)
    expect(find(items, 'Body sunscreen')).toEqual([expect.objectContaining({ category: 'Hot' })])
  })
  it('never repeats any item, whatever is picked', () => {
    const all = lists.activities.map((a) => a.id)
    const items = buildList(answers({ day: 'hot', night: 'cold', there: 'driving', around: ['driving'], activities: all }), lists)
    expect(new Set(items.map((i) => i.key)).size).toBe(items.length)
  })
  it('treats differently written names as the same item', () => {
    const custom = { ...lists, always: ['Glasses'], warm: ['  glasses '] }
    expect(find(buildList(answers(), custom), 'glasses')).toHaveLength(1)
  })
})

describe('My list changes', () => {
  it('headphones and phone charger are always items; no boarding pass when flying', () => {
    const items = buildList(answers({ there: 'flying' }), lists)
    expect(find(items, 'Headphones')).toEqual([expect.objectContaining({ category: 'Always' })])
    expect(find(items, 'Phone charger')).toEqual([expect.objectContaining({ category: 'Always' })])
    expect(find(items, 'Boarding pass')).toEqual([])
    expect(items.filter((i) => i.category === 'Flying').map((i) => i.name)).toEqual(['Passport or ID', 'Neck pillow'])
  })
  it('jewelry is an always item, not under Nice dinners', () => {
    const items = buildList(answers({ activities: ['nice-dinners'] }), lists)
    expect(find(items, 'Jewelry')).toEqual([expect.objectContaining({ category: 'Always' })])
    expect(items.filter((i) => i.category === 'Nice dinners').map((i) => i.name)).toEqual(['Dinner outfit'])
    expect(find(items, 'Dress shoes')).toEqual([expect.objectContaining({ category: 'Shoes' })])
  })
  it('headphones and phone charger are on a driving trip too', () => {
    const items = buildList(answers({ there: 'driving', around: ['driving'] }), lists)
    expect(find(items, 'Headphones')).toHaveLength(1)
    expect(find(items, 'Phone charger')).toHaveLength(1)
  })
})

describe('Face and body sunscreen are different items', () => {
  it('face under Always, body under Beach when it is not hot', () => {
    const items = buildList(answers({ activities: ['beach'] }), lists)
    expect(find(items, 'Face sunscreen')[0].category).toBe('Always')
    expect(find(items, 'Body sunscreen')[0].category).toBe('Beach')
  })
})

describe('Day and night weather', () => {
  it('a hot day and a cold night give both Hot and Cold items', () => {
    const cats = new Set(buildList(answers({ day: 'hot', night: 'cold' }), lists).map((i) => i.category))
    expect(cats.has('Hot')).toBe(true)
    expect(cats.has('Cold')).toBe(true)
  })
  it('a warm day and a warm night give the Warm items once', () => {
    const items = buildList(answers({ day: 'warm', night: 'warm' }), lists)
    expect(items.filter((i) => i.category === 'Warm')).toHaveLength(lists.warm.length)
    expect(items.some((i) => i.category === 'Cold' || i.category === 'Hot')).toBe(false)
  })
  it('keeps the order: Always, weather, getting there, getting around, activities as picked (shoes aside)', () => {
    const items = buildList(answers({ day: 'hot', night: 'cold', activities: ['swimming', 'hiking'] }), lists)
    const order = [...new Set(items.map((i) => i.category))].filter((c) => c !== 'Shoes')
    expect(order).toEqual(['Always', 'Hot', 'Cold', 'Flying', 'Walking a lot', 'Swimming', 'Hiking'])
  })
})

describe('Still to pack counts what is left', () => {
  it('20 items with 8 packed shows 12', () => {
    const items = Array.from({ length: 20 }, (_, n) => ({ key: `k${n}`, name: `Item ${n}`, category: 'Always', packed: n < 8 }))
    expect(stillToPack(items)).toBe(12)
  })
  it('a new list starts all unpacked, and ticking then unticking puts the count back', () => {
    const trip: Trip = { id: 't', name: 'Lisbon', leave: '2027-05-03', back: '2027-05-07', answers: answers(), items: buildList(answers(), lists) }
    const total = trip.items.length
    expect(stillToPack(trip.items)).toBe(total)
    const packed = setPacked(trip, 'glasses', true)
    expect(stillToPack(packed.items)).toBe(total - 1)
    expect(stillToPack(setPacked(packed, 'glasses', false).items)).toBe(total)
  })
})

describe('Trip length', () => {
  it('leave May 3, come back May 7 is 5 days', () => {
    expect(tripDays('2027-05-03', '2027-05-07')).toBe(5)
  })
  it('leaving and coming back the same day is 1 day', () => {
    expect(tripDays('2027-05-03', '2027-05-03')).toBe(1)
  })
  it('crosses a month and a clock change correctly', () => {
    expect(tripDays('2027-03-27', '2027-04-02')).toBe(7)
  })
  it('says "1 day" and "5 days"', () => {
    expect(daysLabel(1)).toBe('1 day')
    expect(daysLabel(5)).toBe('5 days')
  })
  it('coming back before leaving is 0 days', () => {
    expect(tripDays('2027-05-07', '2027-05-03')).toBe(0)
  })
})

describe('Saved in this browser', () => {
  it('the first time, My starting lists are a copy of the built-in lists and there are no trips', () => {
    const store = memoryStore()
    const data = loadData(store)
    expect(data.trips).toEqual([])
    expect(data.startingLists).toEqual(BUILT_IN_LISTS)
    expect(data.startingLists).not.toBe(BUILT_IN_LISTS)
  })
  it('a trip and what is packed are still there after a reload', () => {
    const store = memoryStore()
    const data = loadData(store)
    const a = answers({ day: 'hot', night: 'cold', activities: ['beach'] })
    let trip: Trip = { id: 't1', name: 'Lisbon', leave: '2027-05-03', back: '2027-05-07', answers: a, items: buildList(a, data.startingLists) }
    trip = setPacked(trip, 'glasses', true)
    saveData({ ...data, trips: [trip] }, store)

    const reloaded = loadData(store)
    expect(reloaded.trips).toHaveLength(1)
    expect(reloaded.trips[0].name).toBe('Lisbon')
    expect(reloaded.trips[0].items.find((i) => i.key === 'glasses')?.packed).toBe(true)
    expect(stillToPack(reloaded.trips[0].items)).toBe(trip.items.length - 1)
  })
  it('older saved starting lists get the new built-in lists, and saved trips stay as they were', () => {
    const store = memoryStore()
    const oldTrip: Trip = { id: 'old', name: 'Lisbon', leave: '2027-05-03', back: '2027-05-07', answers: answers(), items: [{ key: 'boarding pass', name: 'Boarding pass', category: 'Flying', packed: true }] }
    store.m.set(STORAGE_KEY, JSON.stringify({ version: 1, startingLists: { ...BUILT_IN_LISTS, flying: ['Boarding pass'] }, trips: [oldTrip] }))
    const data = loadData(store)
    expect(data.startingLists).toEqual(BUILT_IN_LISTS)
    // the trip is kept, with only the one-time fix applied (its boarding pass goes)
    expect(data.trips).toEqual([{ ...oldTrip, items: [] }])
  })
  it('unreadable saved data starts fresh instead of breaking', () => {
    const store = memoryStore()
    store.m.set(STORAGE_KEY, '{not json')
    expect(loadData(store).trips).toEqual([])
  })
  it('lists trips by the date I leave', () => {
    const t = (name: string, leave: string): Trip => ({ id: name, name, leave, back: leave, answers: answers(), items: [] })
    expect(sortedTrips([t('B', '2027-06-01'), t('A', '2027-05-01')]).map((x) => x.name)).toEqual(['A', 'B'])
  })
})

describe('Clothes and accessories under each category', () => {
  const inCat = (items: ReturnType<typeof buildList>, c: string) => items.filter((i) => i.category === c)
  it('Hot splits into Clothes (sun hat) and Accessories (body sunscreen, water bottle); sandals are shoes', () => {
    const parts = splitCategory(inCat(buildList(answers({ day: 'hot', night: 'hot' }), lists), 'Hot'))
    expect(parts.split).toBe(true)
    expect(parts.clothes.map((i) => i.name)).toEqual(['Sun hat'])
    expect(parts.accessories.map((i) => i.name)).toEqual(['Body sunscreen', 'Water bottle'])
    expect(parts.shoes).toEqual([])
  })
  it('a category with no clothes, like Always or Flying, is not split', () => {
    const items = buildList(answers(), lists)
    expect(splitCategory(inCat(items, 'Always')).split).toBe(false)
    expect(splitCategory(inCat(items, 'Flying')).split).toBe(false)
  })
  it('activities split too: Beach has a swimsuit under Clothes', () => {
    const parts = splitCategory(inCat(buildList(answers({ activities: ['beach'] }), lists), 'Beach'))
    expect(parts.clothes.map((i) => i.name)).toEqual(['Swimsuit'])
    expect(parts.shoes).toEqual([])
  })
  it('older saved items without a kind are sorted by name', () => {
    expect(itemKind('Warm coat')).toBe('clothes')
    expect(itemKind('Hiking boots')).toBe('shoes')
    expect(splitCategory([{ key: 'jeans', name: 'Jeans', category: 'Warm', packed: false }]).clothes).toHaveLength(1)
  })
})

describe('Cold list', () => {
  it('has no beanie; scarf and gloves are accessories', () => {
    const items = buildList(answers({ day: 'cold', night: 'cold' }), lists).filter((i) => i.category === 'Cold')
    const parts = splitCategory(items)
    expect(items.some((i) => i.name === 'Beanie')).toBe(false)
    expect(parts.clothes.map((i) => i.name)).toEqual(['Warm coat', 'Sweater', 'Thermal layer'])
    expect(parts.accessories.map((i) => i.name)).toEqual(['Scarf', 'Gloves'])
  })
})

// ---- Slice 2: Outfit days, Extras, and the suitcase ----
const lisbonAnswers = answers({ day: 'hot', night: 'cold', activities: ['beach', 'hiking'] })
const lisbon = (): Trip => ({ id: 'l', name: 'Lisbon', leave: '2027-05-03', back: '2027-05-07', answers: lisbonAnswers, items: buildList(lisbonAnswers, lists) })
const names = (t: Trip) => boardGroups(t).map((g) => g.name)

describe('One outfit group per day', () => {
  it('a 5-day trip (day 1 is travel) has Outfit day 1 to 4 and Extra outfits, right after Always', () => {
    expect(names(lisbon()).slice(0, 6)).toEqual(['Always', 'Outfit day 1', 'Outfit day 2', 'Outfit day 3', 'Outfit day 4', 'Extra outfits'])
  })
  it('a 1-day trip has one outfit day', () => {
    expect(names({ ...lisbon(), back: '2027-05-03' }).filter((n) => n.startsWith('Outfit'))).toEqual(['Outfit day 1'])
  })
  it('what I type goes into that day, starts unpacked, and counts in still to pack', () => {
    const t = lisbon()
    const after = addTypedItem(t, 'Outfit day 1', '  shorts ', 'a').trip
    const day1 = boardGroups(after).find((g) => g.name === 'Outfit day 1')!
    expect(day1.items.map((i) => i.name)).toEqual(['shorts'])
    expect(day1.items[0].packed).toBe(false)
    expect(stillToPack(after.items)).toBe(stillToPack(t.items) + 1)
  })
  it('the same clothes can go on two days', () => {
    let t = addTypedItem(lisbon(), 'Outfit day 1', 'Jeans', 'a').trip
    t = addTypedItem(t, 'Outfit day 2', 'Jeans', 'b').trip
    expect(t.items.filter((i) => i.name === 'Jeans')).toHaveLength(2)
  })
  it('empty text adds nothing', () => {
    const t = lisbon()
    const r = addTypedItem(t, 'Extra outfits', '   ', 'a')
    expect(r.error).toBeTruthy()
    expect(r.trip).toBe(t)
  })
})

describe('Category order', () => {
  it('Always, outfit days, Extra outfits, Shoes, the rest as picked, Extras last', () => {
    expect(names(lisbon())).toEqual([
      'Always', 'Outfit day 1', 'Outfit day 2', 'Outfit day 3', 'Outfit day 4', 'Extra outfits',
      'Shoes', 'Hot', 'Cold', 'Flying', 'Walking a lot', 'Beach', 'Hiking', 'Extras',
    ])
  })
})

describe('All shoes sit together', () => {
  it('hiking boots and sandals both show under Shoes', () => {
    const shoes = boardGroups(lisbon()).find((g) => g.name === 'Shoes')!
    expect(shoes.items.map((i) => i.name)).toEqual(expect.arrayContaining(['Hiking boots', 'Sandals']))
    expect(boardGroups(lisbon()).filter((g) => g.name !== 'Shoes').flatMap((g) => g.items).some((i) => i.kind === 'shoes')).toBe(false)
  })
  it('a trip saved before Shoes existed shows its sandals under Shoes too', () => {
    const old: Trip = { ...lisbon(), items: [{ key: 'sandals', name: 'Sandals', category: 'Hot', packed: true }] }
    expect(boardGroups(old).find((g) => g.name === 'Shoes')?.items.map((i) => i.name)).toEqual(['Sandals'])
  })
  it('Clothes and Accessories inside categories still work once shoes move out', () => {
    const hot = boardGroups(lisbon()).find((g) => g.name === 'Hot')!
    const parts = splitCategory(hot.items)
    expect(parts.clothes.map((i) => i.name)).toEqual(['Sun hat'])
    expect(parts.accessories.map((i) => i.name)).toEqual(['Body sunscreen', 'Water bottle'])
  })
})

describe('Extras belong to one trip', () => {
  it('wedding gift added to Lisbon is only on Lisbon, under Extras', () => {
    const l = addTypedItem(lisbon(), 'Extras', 'wedding gift', 'g').trip
    const porto = { ...lisbon(), id: 'p', name: 'Porto' }
    expect(boardGroups(l).at(-1)).toEqual(expect.objectContaining({ name: 'Extras', items: [expect.objectContaining({ name: 'wedding gift' })] }))
    expect(porto.items.some((i) => i.name === 'wedding gift')).toBe(false)
  })
  it('an Extra already on the list is not added twice', () => {
    const r = addTypedItem(lisbon(), 'Extras', 'glasses', 'g')
    expect(r.error).toMatch(/already on the list, under Always/)
    expect(r.trip.items.filter((i) => i.key.startsWith('typed:'))).toHaveLength(0)
  })
})

describe('Removing items', () => {
  it('any item except an always item can be removed', () => {
    const t = lisbon()
    expect(removeItem(t, 'glasses')).toBe(t)
    const off = removeItem(t, 'hiking boots')
    expect(off.items.some((i) => i.key === 'hiking boots')).toBe(false)
    expect(off.removed).toEqual(['hiking boots'])
  })
  it('removing affects this trip only, and the starting list keeps it', () => {
    removeItem(lisbon(), 'hiking boots')
    expect(lists.activities.find((a) => a.id === 'hiking')!.items).toContain('Hiking boots')
    expect(lisbon().items.some((i) => i.key === 'hiking boots')).toBe(true)
  })
  it('typed outfit items can be removed', () => {
    const t = addTypedItem(lisbon(), 'Outfit day 1', 'shorts', 'a').trip
    expect(removeItem(t, 'typed:a').items.some((i) => i.name === 'shorts')).toBe(false)
  })
})

describe('The suitcase closes at 0', () => {
  it('pack everything: 0 still to pack; unpack one and it is 1 again', () => {
    let t = lisbon()
    for (const i of t.items) t = setPacked(t, i.key, true)
    expect(stillToPack(t.items)).toBe(0)
    t = setPacked(t, 'glasses', false)
    expect(stillToPack(t.items)).toBe(1)
  })
})

describe('Slice 2 is saved', () => {
  it('outfits, extras and removed items are still there after a reload', () => {
    const store = memoryStore()
    const data = loadData(store)
    let t = addTypedItem(lisbon(), 'Outfit day 1', 'shorts', 'a').trip
    t = addTypedItem(t, 'Extras', 'wedding gift', 'b').trip
    t = removeItem(t, 'hiking boots')
    saveData({ ...data, trips: [t] }, store)
    const back = loadData(store).trips[0]
    expect(back.items.map((i) => i.name)).toEqual(expect.arrayContaining(['shorts', 'wedding gift']))
    expect(back.items.some((i) => i.key === 'hiking boots')).toBe(false)
    expect(back.removed).toEqual(['hiking boots'])
  })
})

describe('Weather categories are one plain list', () => {
  it('Hot and Cold have no Clothes or Accessories groups; Beach still does', () => {
    const g = boardGroups(lisbon())
    const of = (n: string) => g.find((x) => x.name === n)!
    expect(splitCategory(of('Hot').items, 'Hot').split).toBe(false)
    expect(splitCategory(of('Cold').items, 'Cold').split).toBe(false)
    expect(splitCategory(of('Beach').items, 'Beach').split).toBe(true)
  })
})

describe('Trips saved before my list changes get fixed once', () => {
  it('drops the boarding pass and moves headphones, phone charger and jewelry under Always, keeping what is packed', () => {
    const store = memoryStore()
    const old: Trip = {
      id: 'n', name: 'Nashville', leave: '2027-05-03', back: '2027-05-05', answers: answers(),
      items: [
        { key: 'glasses', name: 'Glasses', category: 'Always', packed: false },
        { key: 'boarding pass', name: 'Boarding pass', category: 'Flying', packed: false },
        { key: 'headphones', name: 'Headphones', category: 'Flying', packed: true },
        { key: 'phone charger', name: 'Phone charger', category: 'Flying', packed: false },
        { key: 'jewelry', name: 'Jewelry', category: 'Nice dinners', packed: false },
      ],
    }
    store.m.set(STORAGE_KEY, JSON.stringify({ version: 1, builtInListsVersion: 4, startingLists: BUILT_IN_LISTS, trips: [old] }))
    const t = loadData(store).trips[0]
    expect(t.items.map((i) => [i.name, i.category])).toEqual([
      ['Glasses', 'Always'], ['Headphones', 'Always'], ['Phone charger', 'Always'], ['Jewelry', 'Always'],
    ])
    expect(t.items.find((i) => i.key === 'headphones')?.packed).toBe(true)
    // only once: a later load leaves the trip alone
    expect(JSON.parse(store.m.get(STORAGE_KEY)!).tripFixesVersion).toBe(1)
  })
})

// ---- Slice 3: Change, copy and delete trips ----
const details = (t: Trip) => ({ name: t.name, leave: t.leave, back: t.back, answers: t.answers })
const beachTrip = (): Trip => {
  const a = answers({ day: 'hot', night: 'cold', activities: ['beach'] })
  return { id: 'l', name: 'Lisbon', leave: '2027-05-03', back: '2027-05-07', answers: a, items: buildList(a, lists) }
}
const packAll = (t: Trip) => t.items.reduce((acc, i) => setPacked(acc, i.key, true), t)
const item = (t: Trip, name: string) => t.items.find((i) => i.name === name)

describe('Changing answers', () => {
  it('hiking items appear unpacked; beach items go even if packed; the rest stays packed', () => {
    const t = packAll(beachTrip())
    const next = changeTrip(t, { ...details(t), answers: { ...t.answers, activities: ['hiking'] } }, lists)
    expect(item(next, 'Daypack')?.packed).toBe(false)
    expect(item(next, 'Hiking boots')?.packed).toBe(false)
    expect(item(next, 'Beach towel')).toBeUndefined()
    expect(item(next, 'Flip-flops')).toBeUndefined()
    expect(item(next, 'Glasses')?.packed).toBe(true)
    expect(item(next, 'Sun hat')?.packed).toBe(true)
    expect(stillToPack(next.items)).toBe(next.items.filter((i) => !i.packed).length)
  })
  it('an item both beach and hot add stays when beach goes (body sunscreen, under Hot)', () => {
    const t = packAll(beachTrip())
    const next = changeTrip(t, { ...details(t), answers: { ...t.answers, activities: [] } }, lists)
    expect(item(next, 'Body sunscreen')).toEqual(expect.objectContaining({ category: 'Hot', packed: true }))
  })
  it('an item that moves to another category keeps its tick (walking shoes from city walking, then walking a lot)', () => {
    const a = answers({ around: ['driving'], activities: ['city-walking'] })
    let t: Trip = { ...beachTrip(), answers: a, items: buildList(a, lists) }
    t = setPacked(t, 'comfortable walking shoes', true)
    const next = changeTrip(t, { ...details(t), answers: { ...a, around: ['walking'], activities: [] } }, lists)
    expect(item(next, 'Comfortable walking shoes')?.packed).toBe(true)
  })
  it('changing the name and dates is saved on the trip', () => {
    const t = beachTrip()
    const next = changeTrip(t, { ...details(t), name: 'Lisboa', leave: '2027-05-04', back: '2027-05-09' }, lists)
    expect([next.name, next.leave, next.back]).toEqual(['Lisboa', '2027-05-04', '2027-05-09'])
  })
  it('the order follows the answers: a new activity comes after the others, Extras still last', () => {
    const t = beachTrip()
    const next = changeTrip(t, { ...details(t), answers: { ...t.answers, activities: ['beach', 'swimming'] } }, lists)
    const n = boardGroups(next).map((g) => g.name)
    expect(n.slice(-3)).toEqual(['Beach', 'Swimming', 'Extras'])
  })
  it('an item from an older starting list stays while its category is still picked', () => {
    const t = { ...beachTrip(), items: [...beachTrip().items, { key: 'beanie', name: 'Beanie', category: 'Cold', from: 'Cold', packed: true }] }
    const next = changeTrip(t, { ...details(t), answers: { ...t.answers, activities: ['hiking'] } }, lists)
    expect(item(next, 'Beanie')?.packed).toBe(true)
  })
})

describe('Removed stays removed', () => {
  it('boots removed, then beach added, boots stay off', () => {
    const a = answers({ activities: ['hiking'] })
    let t: Trip = { ...beachTrip(), answers: a, items: buildList(a, lists) }
    t = removeItem(t, 'hiking boots')
    const next = changeTrip(t, { ...details(t), answers: { ...a, activities: ['hiking', 'beach'] } }, lists)
    expect(item(next, 'Hiking boots')).toBeUndefined()
    expect(item(next, 'Beach towel')).toBeDefined()
  })
})

describe('Changing dates', () => {
  it('changes the number of outfit groups', () => {
    const t = beachTrip()
    const longer = changeTrip(t, { ...details(t), back: '2027-05-09' }, lists)
    expect(boardGroups(longer).filter((g) => g.name.startsWith('Outfit day'))).toHaveLength(6)
  })
  it("shortening a trip moves the removed days' clothes into Extra outfits", () => {
    let t = addTypedItem(beachTrip(), 'Outfit day 4', 'linen shirt', 'a').trip
    t = addTypedItem(t, 'Outfit day 1', 'shorts', 'b').trip
    t = addTypedItem(t, 'Extras', 'wedding gift', 'c').trip
    const shorter = changeTrip(t, { ...details(t), back: '2027-05-06' }, lists)
    const g = boardGroups(shorter)
    expect(g.filter((x) => x.name.startsWith('Outfit day'))).toHaveLength(3)
    expect(g.find((x) => x.name === 'Extra outfits')!.items.map((i) => i.name)).toEqual(['linen shirt'])
    expect(g.find((x) => x.name === 'Outfit day 1')!.items.map((i) => i.name)).toEqual(['shorts'])
    expect(g.find((x) => x.name === 'Extras')!.items.map((i) => i.name)).toEqual(['wedding gift'])
  })
})

describe('A copy starts fresh', () => {
  it("Porto has Lisbon's answers and items, all unpacked; Lisbon is unchanged", () => {
    let l = addTypedItem(beachTrip(), 'Outfit day 1', 'shorts', 'a').trip
    l = removeItem(packAll(l), 'flip-flops')
    const porto = copyTrip(l, 'p', { ...details(l), name: 'Porto' }, lists)
    expect(porto.id).toBe('p')
    expect(porto.name).toBe('Porto')
    expect(porto.answers).toEqual(l.answers)
    expect(porto.items.map((i) => i.name).sort()).toEqual(l.items.map((i) => i.name).sort())
    expect(porto.items.every((i) => !i.packed)).toBe(true)
    expect(l.items.every((i) => i.packed)).toBe(true)
  })
  it('a copy picks up what I have added to My lists since', () => {
    const l = beachTrip()
    const mine = { ...lists, cold: [...lists.cold, 'Rain jacket'] }
    expect(item(copyTrip(l, 'p', details(l), mine), 'Rain jacket')).toBeDefined()
    expect(item(l, 'Rain jacket')).toBeUndefined()
  })
})

describe('Deleting and sorting trips', () => {
  it('deleting takes away only that trip', () => {
    const a = beachTrip()
    const b = { ...beachTrip(), id: 'p', name: 'Porto' }
    expect(deleteTrip([a, b], 'p')).toEqual([a])
  })
  it('a second trip that leaves earlier sorts first', () => {
    const a = beachTrip()
    const b = { ...beachTrip(), id: 'n', name: 'Nashville', leave: '2027-03-01', back: '2027-03-03' }
    expect(sortedTrips([a, b]).map((t) => t.name)).toEqual(['Nashville', 'Lisbon'])
  })
})

describe('Outfit days start the day after I arrive', () => {
  it('May 3 to May 7 is 5 days and 4 outfit days; a 2-day trip has 1; a 1-day trip still has 1', async () => {
    const { outfitDays } = await import('./packing')
    expect(tripDays('2027-05-03', '2027-05-07')).toBe(5)
    expect(outfitDays('2027-05-03', '2027-05-07')).toBe(4)
    expect(outfitDays('2027-05-03', '2027-05-04')).toBe(1)
    expect(outfitDays('2027-05-03', '2027-05-03')).toBe(1)
  })
})

describe('Getting around takes more than one answer', () => {
  it('walking a lot and driving around both add their items, walking first', () => {
    const items = buildList(answers({ around: ['driving', 'walking'] }), lists)
    const cats = [...new Set(items.map((i) => i.category))]
    expect(cats.indexOf('Walking a lot')).toBeGreaterThan(-1)
    expect(cats.indexOf('Driving around')).toBeGreaterThan(cats.indexOf('Walking a lot'))
    expect(find(items, "Driver's license")).toHaveLength(1)
  })
  it('turning one off keeps the other, and the last one can’t be turned off', () => {
    expect(toggleAround(['walking', 'driving'], 'walking')).toEqual(['driving'])
    expect(toggleAround(['driving'], 'driving')).toEqual(['driving'])
    expect(toggleAround(['driving'], 'walking')).toEqual(['walking', 'driving'])
  })
  it('adding driving around to a started trip adds its items unpacked and keeps what was packed', () => {
    let t: Trip = { id: 't', name: 'Nashville', leave: '2027-03-01', back: '2027-03-03', answers: answers(), items: buildList(answers(), lists) }
    t = setPacked(t, 'glasses', true)
    const next = changeTrip(t, { name: t.name, leave: t.leave, back: t.back, answers: answers({ around: ['walking', 'driving'] }) }, lists)
    expect(find(next.items, "Driver's license")).toEqual([expect.objectContaining({ packed: false })])
    expect(find(next.items, 'Glasses')).toEqual([expect.objectContaining({ packed: true })])
  })
  it('a trip saved with one Getting around answer still opens, as a list of one', () => {
    const store = memoryStore()
    const data = loadData(store)
    const old = { id: 'o', name: 'Old', leave: '2027-03-01', back: '2027-03-03', answers: { ...answers(), around: 'driving' }, items: [] }
    store.setItem(STORAGE_KEY, JSON.stringify({ ...data, trips: [old] }))
    expect(loadData(store).trips[0].answers.around).toEqual(['driving'])
    expect(JSON.parse(store.getItem(STORAGE_KEY)!).trips[0].answers.around).toEqual(['driving'])
  })
})
