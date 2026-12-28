CREATE TABLE IF NOT EXISTS catechesis_v3_lessons (
  module_version_id TEXT NOT NULL REFERENCES catechesis_module_versions(id),
  number INTEGER NOT NULL CHECK (number BETWEEN 1 AND 8),
  title TEXT NOT NULL,
  teacher TEXT NOT NULL,
  summary TEXT NOT NULL,
  homily TEXT NOT NULL,
  source_file TEXT NOT NULL,
  source_sha256 TEXT NOT NULL,
  PRIMARY KEY (module_version_id, number)
);
