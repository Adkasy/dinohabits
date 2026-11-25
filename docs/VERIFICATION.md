# Verification coverage

## Core rules

Eleven Vitest cases cover Jakarta midnight, Monday week boundaries, date arithmetic across years, habit creation and selected weekdays, archived intervals, effective-dated schedule edits, partial progress, XP idempotence and corrections, target snapshots, weekly quota caps, pet stage thresholds, and backup validation/round-tripping.

## Browser flows

Seven Playwright scenarios cover:

1. Creating habits, recording partial and complete amounts, repeated edits, persistence after reload, and tasks awarding no XP.
2. Overdue tasks, direct deletion, undo, and rescheduling.
3. Export/import round-trips and separation between demo and real storage.
4. Archival preserving XP and recorded activity, persisted theme choice, and four views fitting 320/390/820/1440 px layouts without horizontal page overflow.
5. Reachable future tasks and early completion.
6. Automated WCAG A/AA checks on all four views in light/dark themes and the new-habit dialog, using axe-core.
7. Failed browser-storage writes keeping the task draft and avoiding false success messages.

These are automated checks, not a complete accessibility certification. Manual screenshot review supplements them for spacing, chart colors, dinosaur rendering, and theme consistency. Real mobile hardware and browser-specific storage eviction are outside the automated coverage.

## Reproduce

```sh
npm ci
npm test
npm run build
npm run test:e2e
```

Windows uses installed Edge by default. Linux/macOS uses Chromium after `npx playwright install --with-deps chromium`. `BASE_URL` can target a deployed build; tests use fresh browser contexts and do not affect another browser's local records.

GitHub Actions repeats unit tests, the production build, browser interactions, responsive checks, and axe checks on Ubuntu with Chromium. Screenshots in this repository are generated from the separate demo workspace.
