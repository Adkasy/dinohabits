# Architecture and behavior

## Data flow

User action → validated input → repository mutation → browser storage → refreshed state → derived progress and charts.

The UI only reports success after a write succeeds. Failed task saves retain the input draft. Corrupt or unsupported stored data produces a recoverable error rather than silently replacing the original. Backups are checked before an import can replace the current data.

`src/domain.ts` contains calendar, scheduling, XP, and history rules. `src/repository.ts` owns persistence. `src/backup.ts` validates backups. React components handle the dashboard, dialogs, companion, and lazily loaded charts.

## Data contracts

- **Habit:** ID, display configuration, target, measurement unit, schedule, creation date, archive state, inactive periods, and configuration history.
- **HabitLog:** one record per habit and calendar date, including value and a target/unit snapshot.
- **Task:** ID, title, planned date, completion timestamp, and a reversible deletion timestamp.
- **Backup:** application marker, schema version, export timestamp, and habits/logs/tasks.

Ownership fields are currently null. They do not grant access or implement authentication. A later cloud release must add authenticated ownership and database policies before storing private shared data.

The real workspace and demo workspace use separate storage keys. Theme preference is shared between them on the same browser. Tabs refresh on focus and storage events; no server polling or subscriptions are used.

## Scheduling and history

All app dates follow Asia/Jakarta, regardless of the device timezone. A week is Monday through Sunday. Habits are never scheduled before their creation date.

Daily habits have one opportunity per day. Selected-weekday habits only appear on those weekdays. Weekly habits accept a chosen number of sessions on any days; each calendar date counts as at most one session, and weekly goal percentages stop at 100%. Extra completed sessions can still earn their ordinary daily XP.

Editing a target affects new records from the current day. Existing records retain their original target snapshot. Schedule edits start next Monday, preserving the current week's denominator. Configuration history preserves earlier schedules. Archival stops future scheduling, and inactive intervals remain excluded after restoration. Logs and XP survive archival.

## Growth rules

- A log meeting its saved target earns 20 XP. Partial progress earns none.
- XP is calculated from current records, so repeated saves cannot award it twice.
- Correcting or undoing a completed log adjusts the total; missing a day does not.
- Every 100 XP adds a level: `floor(total XP / 100) + 1`.
- Stages unlock at levels 1, 2, 5, and 10. The scarf unlocks at level 3 and the cap at level 7.
- Tasks do not contribute XP. There are no pet upkeep requirements or missed-day penalties.

## Backups and persistence boundaries

Import validates format/version, finite nonnegative amounts, targets, valid calendar dates, supported configuration values, unique IDs, unique habit/date logs, and references to existing habits. Files larger than 10 MB are rejected. Import replaces the current local workspace only after explicit confirmation; it does not merge records.

The local-first release has no remote database, cross-device synchronization, installed PWA, push reminders, or server backup. Browsers can clear local storage; JSON export is the available backup mechanism. Cloud sync requires a future adapter and a reviewed migration path, including authentication and conflict handling.

## Delivery

Vercel serves the static production build. No API secrets or external service credentials are required. The repository is private. GitHub Actions runs on pull requests and main with read-only repository permissions; failed browser evidence is retained for seven days.
