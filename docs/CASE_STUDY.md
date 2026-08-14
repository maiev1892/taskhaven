# TaskHaven — Product Engineering Case Study

## The problem

Most task managers require an account, permanent connectivity, or a subscription before they feel useful. TaskHaven explores a calmer alternative: a polished personal planning system whose task data never needs to leave the user's computer.

## Product principles

1. **Private by default** — tasks, activity, focus sessions, backups, and insights stay local.
2. **Calm before clever** — the interface reduces visual noise and reveals detail progressively.
3. **Portable ownership** — versioned JSON exports move safely between the PWA and desktop app.
4. **Trustworthy evolution** — schema migrations and signed releases preserve existing user data.

## Architecture

```mermaid
flowchart TD
  UI[React planning interface] --> SERVICE[Application services]
  SERVICE --> DOMAIN[Task and productivity domain]
  SERVICE --> REPO{Repository contract}
  REPO --> IDB[IndexedDB · PWA]
  REPO --> SQL[SQLite · Tauri Windows]
  DOMAIN --> LOCAL[Local activity, focus, backup, insights]
  RELEASE[GitHub Actions] --> SIGNED[Signed NSIS updater]
  SIGNED --> DESKTOP[TaskHaven desktop]
```

The UI never knows whether tasks live in IndexedDB or SQLite. The repository boundary makes the domain independently testable and lets both products share behavior.

## Notable engineering decisions

### Offline-first storage

The browser build uses IndexedDB and the desktop build uses an application-scoped SQLite database. No task API or authentication service exists, so offline behavior is the default rather than a fallback.

### Safe migrations and recovery

Each model expansion is normalized for older records and represented by an ordered SQLite migration. Task deletion uses a `deletedAt` soft-delete field; Trash restores records for 30 days before local cleanup.

### Local productivity intelligence

Seven-day charts, completion rate, category distribution, and focus duration are calculated in memory from local data. This demonstrates useful analytics without telemetry.

### Desktop delivery

Tauri produces a compact Windows application. GitHub Actions validates web and Rust builds, creates a signed NSIS installer, and publishes updater metadata. Installed clients verify every update with the embedded public key.

## Quality strategy

- Domain tests cover legacy normalization, reminder calculations, calendar grouping, and insights.
- Render tests verify the production application shell and metadata.
- CI runs lint, tests, production web build, Rust checks, and desktop asset preparation.
- Release candidates receive a signed installer build and executable smoke test.
- Visual checks cover responsive layout, empty states, dialogs, and zero browser-console errors.

## Product evolution

- **v0.1:** offline PWA foundation.
- **v0.2:** Tauri desktop, SQLite, signed auto-update, professional visual system.
- **v0.3:** complete planning workflow, reminders, advanced filtering, backup center.
- **v0.4:** focus sessions, insights, calendar, smart views, activity history, Trash, onboarding, and portfolio documentation.

## What this project demonstrates

TaskHaven is more than a CRUD sample. It demonstrates product strategy, domain modeling, platform-specific persistence, local-first privacy, data migration, accessibility, automated testing, CI/CD, signed desktop distribution, and iterative incident recovery.
