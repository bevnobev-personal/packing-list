# Packing list

Answer a few questions about your trip and get a packing list. Runs in the browser.

## Commands
- Start dev server: `npm run dev`
- Run checks: `npm test`
- Screenshots at phone and laptop widths (dev server running): `npm run shots` (saved to `.shots/`)
- Live at: https://packing-list.packing-list.workers.dev (Cloudflare Workers, config in `wrangler.jsonc`)
- Ship updates as a candidate first: `npx wrangler versions upload`, check its preview link, then `npx wrangler versions deploy`. Never `npx wrangler deploy` straight to live.

## Key docs (read before building)
- Product terms and goals: `CONTEXT.md`
- Visual design (colors, fonts, spacing): `DESIGN.md`
- Stack choices: `docs/stack.md`
- New feature specs go in `docs/specs/`; finished ones live in `docs/specs/archive/`.

## Key files
- Which screen shows, and saving after each change: `src/App.tsx`
- The rules for building, changing and copying a trip's list, and the board's groups: `src/lib/packing.ts`
- Everything saved to browser storage, plus backups and the one-time trip fix: `src/lib/storage.ts`
- The built-in starting items for each category: `src/lib/builtInLists.ts`
- My lists rules (adding, renaming and removing items and activities): `src/lib/myLists.ts`
- The screens: `src/screens/` (Trips list, Trip questions, Packing board, My lists)
- The Trip answers strip and the suitcase drawing: `src/components/`

## Working habits
- Check screens in Playwright at phone (390px) and laptop (1280px) widths, with zero console errors.
- Save a git checkpoint after each completed slice or refining change.
- Push to GitHub (`git push`) when wrapping up a work session, after shipping an update, or when I ask for a backup. Not after every checkpoint.
- Course files (`.claude/skills/`, the practice `how-*.md/.html` pages) aren't part of the app.
