CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  color TEXT NOT NULL DEFAULT '#6366f1',
  icon TEXT NOT NULL DEFAULT '📚',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  description TEXT NOT NULL DEFAULT '',
  total_xp INTEGER NOT NULL DEFAULT 0,
  mastery_level INTEGER NOT NULL DEFAULT 0,
  log_count INTEGER NOT NULL DEFAULT 0,
  first_logged_at TEXT,
  last_logged_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS skill_edges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_skill_id INTEGER NOT NULL REFERENCES skills(id),
  target_skill_id INTEGER NOT NULL REFERENCES skills(id),
  edge_type TEXT NOT NULL CHECK(edge_type IN ('prerequisite', 'related', 'parent_child')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(source_skill_id, target_skill_id, edge_type)
);

CREATE TABLE IF NOT EXISTS learning_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  skill_id INTEGER NOT NULL REFERENCES skills(id),
  raw_input TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  effort INTEGER NOT NULL DEFAULT 3 CHECK(effort BETWEEN 1 AND 5),
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  xp_earned INTEGER NOT NULL DEFAULT 0,
  logged_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS achievements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '🏆',
  category TEXT NOT NULL DEFAULT 'general',
  condition_type TEXT NOT NULL,
  condition_value INTEGER NOT NULL,
  hidden INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS user_achievements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  achievement_id INTEGER NOT NULL REFERENCES achievements(id) UNIQUE,
  earned_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS streaks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  start_date TEXT NOT NULL,
  end_date TEXT,
  current_length INTEGER NOT NULL DEFAULT 1,
  longest INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS user_stats (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  total_xp INTEGER NOT NULL DEFAULT 0,
  player_level INTEGER NOT NULL DEFAULT 1,
  total_skills INTEGER NOT NULL DEFAULT 0,
  total_logs INTEGER NOT NULL DEFAULT 0,
  total_categories_explored INTEGER NOT NULL DEFAULT 0,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  achievements_earned INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Views
CREATE VIEW IF NOT EXISTS skill_details AS
SELECT s.*, c.name as category_name, c.color as category_color, c.icon as category_icon
FROM skills s JOIN categories c ON s.category_id = c.id;

CREATE VIEW IF NOT EXISTS recent_activity AS
SELECT ll.*, s.name as skill_name, c.name as category_name, c.color as category_color
FROM learning_logs ll
JOIN skills s ON ll.skill_id = s.id
JOIN categories c ON s.category_id = c.id
ORDER BY ll.logged_at DESC
LIMIT 50;

-- Initialize user_stats row
INSERT OR IGNORE INTO user_stats (id) VALUES (1);
