import { useEffect, useState } from 'react'
import { addTypedItem, buildList, removeItem, setPacked, type Trip } from '@/lib/packing'
import { loadData, saveData, sortedTrips, type AppData } from '@/lib/storage'
import { PackingBoard } from '@/screens/PackingBoard'
import { TripQuestions, type TripStart } from '@/screens/TripQuestions'
import { TripsList } from '@/screens/TripsList'

// Screens live in the address: #/ (Trips list), #/new (Trip questions), #/trip/<id> (Packing board)
function useRoute() {
  const [hash, setHash] = useState(() => window.location.hash)
  useEffect(() => {
    const on = () => setHash(window.location.hash)
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return hash.replace(/^#/, '') || '/'
}

function go(path: string) {
  window.location.hash = path
  window.scrollTo(0, 0)
}

function newId() {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function App() {
  const [data, setData] = useState<AppData>(() => loadData())
  const route = useRoute()

  useEffect(() => {
    saveData(data)
  }, [data])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route])

  function startTrip(t: TripStart) {
    const trip: Trip = { id: newId(), ...t, items: buildList(t.answers, data.startingLists) }
    setData((d) => ({ ...d, trips: [...d.trips, trip] }))
    window.location.replace(`#/trip/${trip.id}`)
  }

  function toggle(tripId: string, key: string, packed: boolean) {
    setData((d) => ({ ...d, trips: d.trips.map((t) => (t.id === tripId ? setPacked(t, key, packed) : t)) }))
  }

  function updateTrip(tripId: string, change: (t: Trip) => Trip) {
    setData((d) => ({ ...d, trips: d.trips.map((t) => (t.id === tripId ? change(t) : t)) }))
  }

  function addItem(trip: Trip, category: string, text: string): string | undefined {
    const id = newId()
    const { error } = addTypedItem(trip, category, text, id)
    if (!error) updateTrip(trip.id, (t) => addTypedItem(t, category, text, id).trip)
    return error
  }

  let screen
  const tripMatch = route.match(/^\/trip\/(.+)$/)
  if (route === '/new') {
    screen = <TripQuestions lists={data.startingLists} onDone={startTrip} />
  } else if (tripMatch) {
    const trip = data.trips.find((t) => t.id === tripMatch[1])
    screen = trip ? (
      <PackingBoard
        trip={trip}
        onToggle={(key, packed) => toggle(trip.id, key, packed)}
        onAdd={(category, text) => addItem(trip, category, text)}
        onRemove={(key) => updateTrip(trip.id, (t) => removeItem(t, key))}
      />
    ) : (
      <TripsList trips={sortedTrips(data.trips)} onStart={() => go('/new')} notFound />
    )
  } else {
    screen = <TripsList trips={sortedTrips(data.trips)} onStart={() => go('/new')} />
  }

  return <div className="mx-auto flex min-h-svh w-full max-w-4xl flex-col px-screen">{screen}</div>
}

export default App
