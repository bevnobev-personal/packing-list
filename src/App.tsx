import { useEffect, useState } from 'react'
import { addTypedItem, buildList, changeTrip, copyTrip, deleteTrip, removeItem, setPacked, type Trip } from '@/lib/packing'
import { backupFileName, loadData, makeBackup, saveData, sortedTrips, type AppData } from '@/lib/storage'
import { MyLists } from '@/screens/MyLists'
import { PackingBoard } from '@/screens/PackingBoard'
import { TripQuestions, type TripStart } from '@/screens/TripQuestions'
import { TripsList } from '@/screens/TripsList'

// Screens live in the address: #/ (Trips list), #/new (Trip questions), #/trip/<id> (Packing board),
// #/trip/<id>/change and #/trip/<id>/copy (Trip questions, filled in), #/lists (My lists)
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

  function saveChanges(trip: Trip, next: TripStart) {
    updateTrip(trip.id, (t) => changeTrip(t, next, data.startingLists))
    window.location.replace(`#/trip/${trip.id}`)
  }

  function saveCopy(trip: Trip, next: TripStart) {
    const copy = copyTrip(trip, newId(), next, data.startingLists)
    setData((d) => ({ ...d, trips: [...d.trips, copy] }))
    window.location.replace(`#/trip/${copy.id}`)
  }

  function saveBackup() {
    const url = URL.createObjectURL(new Blob([makeBackup(data)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = backupFileName()
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const list = (notFound?: boolean) => (
    <TripsList
      trips={sortedTrips(data.trips)}
      onStart={() => go('/new')}
      onDelete={(id) => setData((d) => ({ ...d, trips: deleteTrip(d.trips, id) }))}
      onSaveBackup={saveBackup}
      onOpenBackup={(d) => setData(d)}
      notFound={notFound}
    />
  )

  let screen
  const tripMatch = route.match(/^\/trip\/([^/]+)(?:\/(change|copy))?$/)
  if (route === '/lists') {
    screen = <MyLists lists={data.startingLists} onChange={(l) => setData((d) => ({ ...d, startingLists: l }))} newId={newId} />
  } else if (route === '/new') {
    screen = <TripQuestions lists={data.startingLists} onDone={startTrip} />
  } else if (tripMatch) {
    const trip = data.trips.find((t) => t.id === tripMatch[1])
    const mode = tripMatch[2]
    const details = trip && { name: trip.name, leave: trip.leave, back: trip.back, answers: trip.answers }
    screen = !trip ? (
      list(true)
    ) : mode === 'change' ? (
      <TripQuestions
        key={route}
        lists={data.startingLists}
        initial={details}
        title={`Change ${trip.name}`}
        submitLabel="Save changes"
        backTo={`#/trip/${trip.id}`}
        backLabel={`Back to ${trip.name}`}
        onDone={(next) => saveChanges(trip, next)}
      />
    ) : mode === 'copy' ? (
      <TripQuestions
        key={route}
        lists={data.startingLists}
        initial={{ ...details!, name: `Copy of ${trip.name}`.length <= 60 ? `Copy of ${trip.name}` : trip.name }}
        title={`Copy ${trip.name}`}
        submitLabel="Make my copy"
        onDone={(next) => saveCopy(trip, next)}
      />
    ) : (
      <PackingBoard
        trip={trip}
        onToggle={(key, packed) => toggle(trip.id, key, packed)}
        onAdd={(category, text) => addItem(trip, category, text)}
        onRemove={(key) => updateTrip(trip.id, (t) => removeItem(t, key))}
        lists={data.startingLists}
        onChangeAnswers={(next) => updateTrip(trip.id, (t) => changeTrip(t, next, data.startingLists))}
      />
    )
  } else {
    screen = list()
  }

  return <div className="mx-auto flex min-h-svh w-full max-w-4xl flex-col px-screen">{screen}</div>
}

export default App
