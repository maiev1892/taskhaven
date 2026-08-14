# TaskHaven

> A personal space to plan, focus, and make progress.

TaskHaven is a calm, private task manager that works as an offline PWA and a native Windows desktop application. It requires no account or cloud service: browser builds store tasks in IndexedDB, while the desktop build uses a local SQLite database.

![TaskHaven product preview](public/og.png)

## Highlights

- Offline-first, installable PWA
- Native Windows application powered by Tauri
- Local IndexedDB and SQLite storage adapters
- Today, upcoming, all, and completed views
- Search, priorities, categories, due dates, notes, recurrence, and checklists
- Due times, native local reminders, labels, combined filters, and flexible sorting
- Light, dark, and system themes with keyboard-first navigation
- Automatic local snapshots, validated portable backups, and safe schema migrations
- Portable JSON backup and restore between PWA and desktop
- Responsive and accessible interface
- Automated quality checks and Windows release workflow
- Signed in-app updates delivered through GitHub Releases
- Focus sessions, local productivity insights, monthly calendar, and smart views
- Recoverable Trash, activity history, onboarding, and a local data-management center

## Architecture

```text
React UI
   |
Task application services (tasks, reminders, backup)
   |
Task repository contract
   |-- IndexedDB adapter (PWA)
   `-- SQLite adapter (Tauri)
```

The domain and application layers do not depend on React, IndexedDB, or Tauri. Storage is selected at runtime, which keeps the product testable and allows both distributions to share the same interface and behavior.

### Data and privacy boundaries

- **PWA:** tasks live in the browser's IndexedDB database.
- **Windows:** tasks live in an application-scoped SQLite database.
- **Preferences and snapshots:** stored locally and never transmitted.
- **Updates:** only version metadata and signed packages are fetched from GitHub Releases.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl/Cmd + N` | Create a task |
| `Ctrl/Cmd + K` | Focus global search |
| `Esc` | Close the active detail or settings panel |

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

### Publishing an update

Increment the version in `package.json`, `package-lock.json`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, and `src-tauri/tauri.conf.json`, then push a matching version tag. GitHub Actions signs the updater artifacts using the `TAURI_SIGNING_PRIVATE_KEY` repository secret and attaches `latest.json` to the release. Publish the generated draft release only after its installer assets are complete.

Keep `C:\Users\Ahadi\.tauri\taskhaven-updater-v2.key` and its DPAPI-encrypted credential file `taskhaven-updater.credential.xml` backed up securely. Losing either prevents installed copies from trusting future updates. Never commit these files; only the public key belongs in `tauri.conf.json`.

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
- [x] Signed in-app updates through GitHub Releases
- [x] Native offline reminder notifications
- [x] Complete CRUD, advanced filtering, themes, and automatic backups
- [ ] Application signing and Microsoft Store distribution

See [CHANGELOG.md](CHANGELOG.md) for release-level details.

Read the full [product engineering case study](docs/CASE_STUDY.md) for architecture, privacy, migration, testing, and release decisions.

## License

MIT - created as an open portfolio project.
