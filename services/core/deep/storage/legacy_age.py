"""Recover a best-effort client send time from an unambiguous Deep graph input."""
from uuid import UUID


def _checkpoint_time(identifier):
    if not isinstance(identifier, str):
        return None
    try:
        stamp = UUID(identifier)
    except ValueError:
        return None
    if stamp.version != 6:
        return None
    # UUIDv6 keeps the high 48 timestamp bits ahead of the version nibble.
    ticks = ((stamp.int >> 80) << 12) | ((stamp.int >> 64) & 0xFFF)
    return (ticks - 0x01B21DD213814000) // 10_000


def estimate_legacy_ages(db):
    rows = db.execute("""
        WITH legacy AS (
            SELECT t.owner,t.id,t.created_at,t.last_message_at,
                   (SELECT m.run_id FROM runs r JOIN messages m ON m.run_id=r.id
                    WHERE r.owner=t.owner AND r.thread_id=t.id AND m.role='user'
                    ORDER BY m.rowid DESC LIMIT 1) AS run_id
            FROM threads t WHERE t.last_user_message_at IS NULL
                           AND t.estimated_user_message_at IS NULL
        )
        SELECT l.owner,l.id,l.created_at,l.last_message_at,MIN(c.checkpoint_id) AS checkpoint_id
        FROM legacy l JOIN run_graphs g ON g.run_id=l.run_id
        JOIN checkpoints c ON c.thread_id=g.graph_key
        WHERE c.checkpoint_ns='' AND c.parent_checkpoint_id IS NULL
          AND CASE WHEN json_valid(CAST(c.metadata AS TEXT)) THEN
              json_extract(CAST(c.metadata AS TEXT),'$.source')='input'
              AND json_extract(CAST(c.metadata AS TEXT),'$.step')=-1
              ELSE 0 END
          AND (SELECT COUNT(*) FROM messages WHERE run_id=l.run_id AND role='user')=1
          AND (SELECT COUNT(*) FROM run_graphs WHERE run_id=l.run_id)=1
        GROUP BY l.owner,l.id HAVING COUNT(*)=1
    """).fetchall()
    for row in rows:
        estimate = _checkpoint_time(row["checkpoint_id"])
        if estimate is not None and 0 < row["created_at"] <= estimate <= row["last_message_at"]:
            db.execute(
                "UPDATE threads SET estimated_user_message_at=? WHERE owner=? AND id=?",
                (estimate, row["owner"], row["id"]),
            )
