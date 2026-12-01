CREATE TABLE IF NOT EXISTS folders (
 id TEXT PRIMARY KEY, owner TEXT NOT NULL, name TEXT NOT NULL, name_key TEXT NOT NULL,
 parent_id TEXT, revision INTEGER NOT NULL DEFAULT 0, UNIQUE(owner,id),
 FOREIGN KEY(owner,parent_id) REFERENCES folders(owner,id) DEFERRABLE INITIALLY DEFERRED
);
CREATE UNIQUE INDEX IF NOT EXISTS folder_siblings ON folders(owner,COALESCE(parent_id,''),name_key);
CREATE INDEX IF NOT EXISTS folder_children ON folders(owner,parent_id);
CREATE TRIGGER IF NOT EXISTS folder_created AFTER INSERT ON folders BEGIN
 INSERT INTO owners_revision VALUES(NEW.owner,1) ON CONFLICT(owner) DO UPDATE SET revision=revision+1;
END;
CREATE TRIGGER IF NOT EXISTS folder_changed AFTER UPDATE ON folders BEGIN
 UPDATE owners_revision SET revision=revision+1 WHERE owner=NEW.owner;
END;
CREATE TRIGGER IF NOT EXISTS folder_removed AFTER DELETE ON folders BEGIN
 UPDATE owners_revision SET revision=revision+1 WHERE owner=OLD.owner;
END;
