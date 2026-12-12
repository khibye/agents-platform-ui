CREATE TABLE IF NOT EXISTS threads (
 owner TEXT NOT NULL,id TEXT NOT NULL,title TEXT NOT NULL,agent TEXT NOT NULL,
 archived INTEGER NOT NULL DEFAULT 0,bookmarks TEXT NOT NULL DEFAULT '[]',
 metadata_revision INTEGER NOT NULL DEFAULT 0, queue_revision INTEGER NOT NULL DEFAULT 0,
 queue_paused INTEGER NOT NULL DEFAULT 0,
 created_at INTEGER NOT NULL,last_message_at INTEGER NOT NULL,last_user_message_at INTEGER,
 estimated_user_message_at INTEGER,
 PRIMARY KEY(owner,id)
);
CREATE TABLE IF NOT EXISTS runs (
 id TEXT PRIMARY KEY,owner TEXT NOT NULL,thread_id TEXT NOT NULL,status TEXT NOT NULL,
 prompt TEXT NOT NULL,locale TEXT NOT NULL,state TEXT NOT NULL DEFAULT '{}',
 partial TEXT NOT NULL DEFAULT '',error TEXT,version INTEGER NOT NULL DEFAULT 0,
 FOREIGN KEY(owner,thread_id) REFERENCES threads(owner,id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS runs_thread ON runs(owner,thread_id);
CREATE UNIQUE INDEX IF NOT EXISTS active_run ON runs(owner,thread_id) WHERE status IN ('running','approval');
CREATE TABLE IF NOT EXISTS messages (
 id TEXT PRIMARY KEY,run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
 role TEXT NOT NULL,content TEXT NOT NULL,result TEXT,decision TEXT,sent_at INTEGER
);
CREATE INDEX IF NOT EXISTS messages_run ON messages(run_id);
CREATE TABLE IF NOT EXISTS events (
 cursor INTEGER PRIMARY KEY AUTOINCREMENT,run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
 kind TEXT NOT NULL,payload TEXT NOT NULL,run_version INTEGER
);
CREATE INDEX IF NOT EXISTS events_run ON events(run_id,cursor);
CREATE TABLE IF NOT EXISTS queue (
 id TEXT PRIMARY KEY,owner TEXT NOT NULL,thread_id TEXT NOT NULL,text TEXT NOT NULL,
 editing INTEGER NOT NULL DEFAULT 0,position INTEGER NOT NULL,locale TEXT NOT NULL,
 FOREIGN KEY(owner,thread_id) REFERENCES threads(owner,id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS commands (
 owner TEXT NOT NULL,request_id TEXT NOT NULL,thread_id TEXT NOT NULL,fingerprint TEXT NOT NULL,
 run_id TEXT, PRIMARY KEY(owner,request_id),
 FOREIGN KEY(owner,thread_id) REFERENCES threads(owner,id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS deleted_threads (owner TEXT NOT NULL,id TEXT NOT NULL,PRIMARY KEY(owner,id));
