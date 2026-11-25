# DinoHabits 🦖

**Small steps. Big growth.**

A responsive habit tracker and daily to-do list with a growing dinosaur companion. Designed to make consistency feel encouraging: habit completions earn XP, your dinosaur grows, and missed days never take away previous progress.

The interface uses English and follows Jakarta time for daily and weekly tracking. Light and dark themes cover the entire experience, including charts and the original SVG dinosaur.

![DinoHabits desktop dashboard](docs/screenshots/desktop-light.png)

## What you can do

- Create habits with a checkbox, a numeric goal, or manually recorded duration.
- Schedule habits daily, on selected weekdays, or a flexible number of sessions per week.
- Record partial progress, revisit previous dates, and edit or archive habits without deleting activity history.
- Add daily tasks, edit their dates, complete them, and quickly delete overdue tasks with an undo action. Future tasks stay reachable in Upcoming.
- Earn 20 XP for each completed daily habit goal or session; each 100 XP unlocks another level. Tasks do not award XP.
- Grow Dino through egg, baby, growing, and mighty stages, with a scarf and explorer cap unlocked along the way.
- Explore 7/28/84-day activity charts, weekly habit goals, per-habit history by date, and individual 14-day trends.
- Export and import a validated JSON backup.
- Try an isolated sample workspace with `?demo=1`, without changing your real records.

## Local-first v1

**No login, Supabase connection, or backend is required in this release.** Real records live in this browser's local storage. Demo records use a separate storage key.

Opening the website on another device or browser creates another workspace; it does not synchronize your data. Export a backup before clearing site data or moving to another browser. Import explicitly replaces the current workspace after confirmation. Use a stable production URL because browser storage is specific to an origin.

Supabase and authentication are future additions. The asynchronous repository interface separates persistence from the UI, so a cloud adapter and data migration can be added later. No dormant cloud credentials or public database policies are needed for v1.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Add `?demo=1` to see sample data. No environment variables are required.

```sh
npm test                 # Calendar, scheduling, XP, and backup rules
npm run build            # Strict TypeScript checks + production build
npm run test:e2e         # Browser flows, responsive layouts, and axe checks
npm run format:check     # Source formatting
```

Browser tests use installed Microsoft Edge on Windows. On Linux/macOS, install the test browser first:

```sh
npx playwright install --with-deps chromium
npm run test:e2e
```

Tests start their own local server on port 5174. To test an already running server or the deployed app, set `BASE_URL` to its URL. `PW_CHANNEL` optionally overrides the browser channel. Screenshot capture uses the same variables: `node scripts/capture.mjs`.

## Engineering decisions

| Area          | Choice                                                                                   |
| ------------- | ---------------------------------------------------------------------------------------- |
| Application   | React, TypeScript in strict mode, and Vite                                               |
| Persistence   | Versioned local storage behind an asynchronous repository contract                       |
| Dates         | `Asia/Jakarta`; weeks start Monday; date-only calendar arithmetic                        |
| Habit history | Effective-dated configurations and saved target snapshots                                |
| Gamification  | XP derived from completed records, rather than incremented on every click                |
| Visuals       | Original theme-aware SVG dinosaur; CSS animation respects reduced motion                 |
| Charts        | Recharts, loaded only when opening Insights; data table available for the activity chart |
| Typography    | Self-hosted Manrope; no external font request required                                   |
| Verification  | Vitest, Playwright, and axe-core; GitHub Actions on PRs and main                         |
| Hosting       | Static Vite build on Vercel                                                              |

See [architecture and behavior](docs/ARCHITECTURE.md) and [verification coverage](docs/VERIFICATION.md).

## Screenshots

| Desktop                                                                                 | Mobile                                                                                | Tablet                                     |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------ |
| [Light](docs/screenshots/desktop-light.png) · [Dark](docs/screenshots/desktop-dark.png) | [Light](docs/screenshots/mobile-light.png) · [Dark](docs/screenshots/mobile-dark.png) | [Light](docs/screenshots/tablet-light.png) |

[Insights](docs/screenshots/insights-light.png) · [Dino growth](docs/screenshots/dino-light.png)

Screenshots use explicitly labeled sample data. They do not represent actual user activity.

## Git workflow

`main` holds released code. Feature work uses short-lived branches such as `feat/dinohabits-v1`, conventional commit messages, and a pull request with validation evidence. CI checks core behavior, production builds, browser flows, and automated accessibility. Dependencies and GitHub Actions are pinned.

The repository is private. Portfolio screenshots and the interactive demo can be shared independently; changing repository visibility is a separate owner decision.

## Design reference

The neutral palette with lime accents takes inspiration from [Vinz's Habit Tracker UI on Dribbble](https://dribbble.com/shots/27250238-Mobile-App-UI-Design-Habit-Tracker-App). Layouts, interaction design, implementation, and the SVG dinosaur were developed for DinoHabits; no Dribbble artwork is bundled.
