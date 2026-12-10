# Packing list

Answer a few questions about your trip and get a packing list.

Before every trip I used to start from the same fixed list, cross out what I didn't need and hand write what was missing. This app keeps my "always" items (medications, contacts, glasses) on every list, asks about the weather, how I'm getting there and around, and what I'm doing, and builds a fresh list for that trip. I pack on a suitcase board: tick or drag items into the suitcase, and "Still to pack" counts down.

It keeps several trips, has an outfit group for each day, and lets me edit my own starting lists on the My lists screen.

## Run it on your computer

```
npm install
npm run dev
```

Then open http://localhost:5173.

Run the checks:

```
npm test
```

## Built with

Vite, React, TypeScript and Tailwind CSS, with Vitest for the checks.

## Where your data is saved

Everything stays in your own browser. There's no account and no server. To move your trips and lists to another device, use **Save a backup** and **Open a backup** on the Trips list.
