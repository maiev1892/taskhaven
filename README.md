# TaskHaven

> A quiet place for what matters.

TaskHaven is a personal space to plan, focus, and make progress. It is a thoughtfully designed PWA for organizing your day without accounts, subscriptions, or cloud dependency. Tasks stay in the browser's IndexedDB and can be exported as a portable JSON backup.

## Highlights

- Fully local task storage with IndexedDB
- Installable and offline-capable PWA
- Today, upcoming, all, and completed views
- Search, priorities, categories, due dates, and notes
- Portable JSON backup and restore
- Responsive, accessible interface for desktop and mobile
- Repository abstraction designed for a future Tauri + SQLite adapter

## Architecture

```text
React UI
   ↓
Task application logic
   ↓
Repository boundary
   ↓
IndexedDB (PWA)  →  SQLite (planned Tauri desktop app)
```

The UI is intentionally isolated from storage details. The current browser repository can later be replaced by a Tauri command-backed SQLite repository without redesigning the product surface.

## Local development

Requirements: Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

Then open the local address shown in the terminal. For a production check:

```bash
npm run lint
npm test
```

## Privacy

TaskHaven has no account system and sends no task data to a server. Clearing browser site data will remove local tasks, so use **Export** periodically and keep the downloaded backup somewhere safe.

## Roadmap

- [x] Offline-capable PWA foundation
- [x] Task lifecycle, views, search, and local backup
- [ ] Recurring tasks and reminders
- [ ] Theme preferences
- [ ] Tauri desktop shell
- [ ] SQLite repository adapter and IndexedDB migration

## License

MIT — created as an open portfolio project.
