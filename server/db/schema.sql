CREATE TABLE IF NOT EXISTS config (
  id               INTEGER PRIMARY KEY DEFAULT 1,
  password_hash    TEXT NOT NULL,
  anniversary_date TEXT NOT NULL,
  person1_name     TEXT NOT NULL DEFAULT '我',
  person2_name     TEXT NOT NULL DEFAULT '你'
);

CREATE TABLE IF NOT EXISTS cities (
  id            INTEGER PRIMARY KEY,
  province_code TEXT NOT NULL,
  province_name TEXT NOT NULL,
  city_name     TEXT NOT NULL,
  pinyin        TEXT,
  longitude     REAL,
  latitude      REAL
);

CREATE TABLE IF NOT EXISTS memories (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  city_id    INTEGER NOT NULL REFERENCES cities(id),
  date       TEXT NOT NULL,
  content    TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS photos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  memory_id  INTEGER NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
  filename   TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_memories_city_id ON memories(city_id);
CREATE INDEX IF NOT EXISTS idx_photos_memory_id ON photos(memory_id);
CREATE INDEX IF NOT EXISTS idx_cities_province_code ON cities(province_code);
