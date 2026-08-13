# TaskHaven

> A personal space to plan, focus, and make progress.

TaskHaven is a calm, private task manager that works as an offline PWA and a native Windows desktop application. It requires no account or cloud service: browser builds store tasks in IndexedDB, while the desktop build uses a local SQLite database.

## Highlights

- Offline-first, installable PWA
- Native Windows application powered by Tauri
- Local IndexedDB and SQLite storage adapters
- Today, upcoming, all, and completed views
- Search, priorities, categories, due dates, notes, recurrence, and checklists
- Portable JSON backup and restore between PWA and desktop
- Responsive and accessible interface
- Automated quality checks and Windows release workflow

## Architecture

```text
React UI
   |
Task application service
   |
Task repository contract
   |-- IndexedDB adapter (PWA)
   `-- SQLite adapter (Tauri)
```

The domain and application layers do not depend on React, IndexedDB, or Tauri. Storage is selected at runtime, which keeps the product testable and allows both distributions to share the same interface and behavior.

## Web development

Requirements: Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

Open the local address printed in the terminal. The PWA can be installed from a supported browser and remains usable offline after its first successful load.

## Windows development

Install the Windows prerequisites from the [Tauri documentation](https://v2.tauri.app/start/prerequisites/), including Rust, Microsoft C++ Build Tools, and WebView2. Then run:

```bash
npm install
npm run desktop:dev
```

Create signed-ready installer artifacts locally with:

```bash
npm run desktop:build
```

The generated `.exe` and `.msi` installers are written to `src-tauri/target/release/bundle/`. Pushing a version tag such as `v0.2.0` starts the Windows release workflow and creates a draft GitHub release.

## Quality checks

```bash
npm run lint
npm test
cargo check --manifest-path src-tauri/Cargo.toml
```

## Privacy and data portability

TaskHaven sends no task data to a server. Browser data can be removed when site data is cleared, and desktop data remains on the device. Use **Export** to create a JSON backup; use **Import** to restore it or move tasks between the PWA and desktop app.

## Status

- [x] Offline PWA and IndexedDB persistence
- [x] Clean domain, application, and infrastructure layers
- [x] Recurrence and checklist data model
- [x] Tauri desktop shell and SQLite adapter
- [x] Windows NSIS and MSI packaging
- [x] CI quality checks and automated draft releases
- [ ] Reminder notifications
- [ ] Application signing and Microsoft Store distribution

## License

MIT - created as an open portfolio project.
