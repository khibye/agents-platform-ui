BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS dangerous_executions(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL,thread_id TEXT NOT NULL,
 message_order INTEGER NOT NULL,tool TEXT NOT NULL,status TEXT NOT NULL,
 FOREIGN KEY(owner,thread_id) REFERENCES threads(owner,id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS dangerous_by_thread
 ON dangerous_executions(owner,thread_id,message_order);
-- Existing approved decisions cannot prove a write did not happen, including lost receipts.
-- Run once: future decisions are fenced at the actual invocation boundary.
CREATE TABLE IF NOT EXISTS editing_migrations(version INTEGER PRIMARY KEY);
INSERT OR IGNORE INTO dangerous_executions
 SELECT 'legacy-'||e.cursor,r.owner,r.thread_id,
 COALESCE((SELECT MAX(m.rowid) FROM messages m WHERE m.run_id=r.id AND m.role='user'),0),
 COALESCE(json_extract(e.payload,'$.tool'),'legacy-unknown'),'completed'
 FROM events e JOIN runs r ON r.id=e.run_id
 WHERE e.kind='tool_decision' AND json_extract(e.payload,'$.outcome')='approved'
 AND NOT EXISTS(SELECT 1 FROM editing_migrations WHERE version=1);
INSERT OR IGNORE INTO editing_migrations VALUES(1);
COMMIT;
