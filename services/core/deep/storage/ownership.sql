CREATE TABLE IF NOT EXISTS run_graphs(
    graph_key TEXT PRIMARY KEY,
    run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS graphs_by_run ON run_graphs(run_id);

-- A steer creates a new graph for the same run. Retain every key until deletion.
CREATE TRIGGER IF NOT EXISTS graph_assigned AFTER UPDATE OF state ON runs
WHEN json_extract(NEW.state,'$.graph_key') IS NOT NULL
 AND json_extract(NEW.state,'$.graph_key') IS NOT json_extract(OLD.state,'$.graph_key')
BEGIN
    INSERT INTO run_graphs VALUES(json_extract(NEW.state,'$.graph_key'), NEW.id);
END;

CREATE TRIGGER IF NOT EXISTS graph_erased AFTER DELETE ON run_graphs BEGIN
    DELETE FROM checkpoints WHERE thread_id=OLD.graph_key;
    DELETE FROM writes WHERE thread_id=OLD.graph_key;
END;

-- A cancelled worker might finish saving after the user deletes its thread.
CREATE TRIGGER IF NOT EXISTS checkpoint_has_run BEFORE INSERT ON checkpoints
WHEN NOT EXISTS(SELECT 1 FROM run_graphs WHERE graph_key=NEW.thread_id)
BEGIN SELECT RAISE(ABORT,'Graph no longer belongs to a run'); END;

CREATE TRIGGER IF NOT EXISTS write_has_run BEFORE INSERT ON writes
WHEN NOT EXISTS(SELECT 1 FROM run_graphs WHERE graph_key=NEW.thread_id)
BEGIN SELECT RAISE(ABORT,'Graph no longer belongs to a run'); END;
