-- Counters track durable changes that matter to conversation lists.
-- Text deltas are already transported through the per-run event cursor.
CREATE TABLE IF NOT EXISTS owners_revision(owner TEXT PRIMARY KEY,revision INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS threads_revision(
 owner TEXT NOT NULL,id TEXT NOT NULL, revision INTEGER NOT NULL,PRIMARY KEY(owner,id),
 FOREIGN KEY(owner,id) REFERENCES threads(owner,id) ON DELETE CASCADE
);
INSERT OR IGNORE INTO owners_revision SELECT owner,1 FROM threads;
INSERT OR IGNORE INTO threads_revision SELECT owner,id,1 FROM threads;

CREATE TRIGGER IF NOT EXISTS list_thread_created AFTER INSERT ON threads BEGIN
 INSERT INTO owners_revision VALUES(NEW.owner,1) ON CONFLICT(owner) DO UPDATE SET revision=revision+1;
 INSERT INTO threads_revision VALUES(NEW.owner,NEW.id,1);
END;
CREATE TRIGGER IF NOT EXISTS list_thread_deleted AFTER DELETE ON threads BEGIN
 UPDATE owners_revision SET revision=revision+1 WHERE owner=OLD.owner;
END;
CREATE TRIGGER IF NOT EXISTS list_thread_changed AFTER UPDATE ON threads BEGIN
 UPDATE owners_revision SET revision=revision+1 WHERE owner=NEW.owner;
 UPDATE threads_revision SET revision=revision+1 WHERE owner=NEW.owner AND id=NEW.id;
END;
CREATE TRIGGER IF NOT EXISTS list_run_created AFTER INSERT ON runs BEGIN
 UPDATE owners_revision SET revision=revision+1 WHERE owner=NEW.owner;
 UPDATE threads_revision SET revision=revision+1 WHERE owner=NEW.owner AND id=NEW.thread_id;
END;
CREATE TRIGGER IF NOT EXISTS list_run_changed AFTER UPDATE OF status,version ON runs BEGIN
 UPDATE owners_revision SET revision=revision+1 WHERE owner=NEW.owner;
 UPDATE threads_revision SET revision=revision+1 WHERE owner=NEW.owner AND id=NEW.thread_id;
END;
