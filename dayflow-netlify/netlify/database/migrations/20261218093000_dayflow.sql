CREATE TABLE users (
 id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
 salt TEXT NOT NULL, verifier TEXT NOT NULL, preferences TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE sessions (
 digest TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires BIGINT NOT NULL
);

CREATE INDEX session_expiry ON sessions(expires);

CREATE TABLE attempts (key TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires BIGINT NOT NULL);

CREATE TABLE tasks (
 id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL, description TEXT, category TEXT, priority TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
 due_date TEXT, scheduled_time TEXT, completed_at TEXT, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX task_schedule ON tasks(user_id,due_date,scheduled_time);

CREATE TABLE habits (
 id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 name TEXT NOT NULL, started_on TEXT NOT NULL, UNIQUE(user_id,name)
);

CREATE TABLE habit_logs (habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE, day TEXT NOT NULL, PRIMARY KEY(habit_id,day));

CREATE TABLE focus_sessions (
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, id TEXT NOT NULL,
 task_id INTEGER REFERENCES tasks(id) ON DELETE SET NULL, duration_minutes INTEGER NOT NULL, finished_ms BIGINT NOT NULL,
 PRIMARY KEY(user_id,id)
);

CREATE TABLE notifications (
 id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE, title TEXT NOT NULL, kind TEXT NOT NULL,
 deadline TEXT NOT NULL, is_read INTEGER NOT NULL DEFAULT 0, UNIQUE(user_id,task_id,kind,deadline)
);

CREATE UNIQUE INDEX habit_names ON habits(user_id,lower(name));
