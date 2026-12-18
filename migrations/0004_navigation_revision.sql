CREATE TABLE IF NOT EXISTS navigation_revision (id INTEGER PRIMARY KEY CHECK (id = 1), revision INTEGER NOT NULL);
INSERT OR IGNORE INTO navigation_revision (id, revision) VALUES (1, 0);
CREATE TRIGGER IF NOT EXISTS navigation_revision_insert AFTER INSERT ON web_navigation BEGIN
  UPDATE navigation_revision SET revision = revision + 1 WHERE id = 1;
END;
CREATE TRIGGER IF NOT EXISTS navigation_revision_update AFTER UPDATE ON web_navigation BEGIN
  UPDATE navigation_revision SET revision = revision + 1 WHERE id = 1;
END;
CREATE TRIGGER IF NOT EXISTS navigation_revision_delete AFTER DELETE ON web_navigation BEGIN
  UPDATE navigation_revision SET revision = revision + 1 WHERE id = 1;
END;
