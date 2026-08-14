# Changelog

All notable TaskHaven changes are documented here. The project follows Semantic Versioning.

## [0.4.1] - 2026-08-14

### Fixed

- Prevented WebView2 from showing a stale unstyled application shell on first launch.
- Added a versioned startup URL and explicit no-cache metadata for packaged desktop HTML.

## [0.4.0] - 2026-08-14

### Added

- Focus Mode with 25/50-minute sessions and local history.
- Seven-day productivity insights, completion rates, focused time, and category distribution.
- Monthly calendar and Smart Views for overdue and high-priority work.
- Thirty-day Trash recovery, permanent deletion, and local activity history.
- First-run onboarding and a data-management center with snapshot visibility.
- A complete portfolio case study covering architecture, privacy, migrations, CI/CD, and signed delivery.

### Changed

- Shortcut hints were removed from the primary interface while keyboard accessibility remains available.
- Windows releases now use NSIS exclusively so in-app updates match the installed EXE format.

## [0.3.0] - 2026-08-14

### Added

- Complete task lifecycle with detail, edit, delete confirmation, completion, reopen, and undo delete.
- Due times, overdue indicators, recurring tasks, and offline Windows reminders.
- Custom categories, color-conscious priorities, labels, subtasks, combined filters, and sorting.
- Light, dark, and system themes plus date-format preferences and keyboard shortcuts.
- Validated versioned JSON import/export, five-device-snapshot automatic backup, and one-click restore.
- Professional settings/about experience, skeletons, empty states, toasts, responsive layouts, and update controls.
- Expanded migration, reminder, backup-schema, and rendered-application tests.

### Changed

- Desktop database schema automatically migrates existing v0.2.x tasks without data loss.
- Task cards now open a dedicated information panel for a calmer planning workflow.

## [0.2.3] - 2026-08-14

- Fixed packaged CSS and JavaScript asset paths in Windows builds.
