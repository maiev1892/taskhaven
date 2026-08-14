use tauri_plugin_sql::{Migration, MigrationKind};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let migrations = vec![Migration {
        version: 1,
        description: "create_tasks_table",
        sql: r#"
          CREATE TABLE IF NOT EXISTS tasks (
            id TEXT PRIMARY KEY NOT NULL,
            title TEXT NOT NULL,
            notes TEXT NOT NULL DEFAULT '',
            due_date TEXT NOT NULL,
            priority TEXT NOT NULL DEFAULT 'medium',
            category TEXT NOT NULL DEFAULT 'Personal',
            completed INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            sort_order INTEGER NOT NULL DEFAULT 0,
            recurrence TEXT NOT NULL DEFAULT 'none',
            subtasks_json TEXT NOT NULL DEFAULT '[]'
          );
          CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
        "#,
        kind: MigrationKind::Up,
    }, Migration {
        version: 2,
        description: "add_planning_fields",
        sql: r#"
          ALTER TABLE tasks ADD COLUMN due_time TEXT NOT NULL DEFAULT '';
          ALTER TABLE tasks ADD COLUMN reminder TEXT NOT NULL DEFAULT 'none';
          ALTER TABLE tasks ADD COLUMN labels_json TEXT NOT NULL DEFAULT '[]';
          ALTER TABLE tasks ADD COLUMN completed_at TEXT;
          CREATE INDEX IF NOT EXISTS idx_tasks_completed ON tasks(completed);
        "#,
        kind: MigrationKind::Up,
    }, Migration {
        version: 3,
        description: "add_soft_delete",
        sql: r#"
          ALTER TABLE tasks ADD COLUMN deleted_at TEXT;
          CREATE INDEX IF NOT EXISTS idx_tasks_deleted_at ON tasks(deleted_at);
        "#,
        kind: MigrationKind::Up,
    }];

    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:taskhaven.db", migrations)
                .build(),
        );

    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_updater::Builder::new().build());

    builder
        .run(tauri::generate_context!())
        .expect("error while running TaskHaven");
}
