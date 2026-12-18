-- Submissions needing manual attention stay pending, but no longer block the agent queue.
CREATE TABLE IF NOT EXISTS submission_review_failure (
  submission_id INTEGER PRIMARY KEY REFERENCES submit(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
