import sqlite3
from contextlib import closing, contextmanager
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException


class Store:
    def __init__(self, path: Path):
        self.path = path
        path.parent.mkdir(parents=True, exist_ok=True)
        with self.connect() as db:
            db.executescript(Path(__file__).with_name("schema.sql").read_text())

    @contextmanager
    def connect(self):
        with closing(sqlite3.connect(self.path, timeout=8)) as db:
            db.row_factory = sqlite3.Row
            db.execute("PRAGMA foreign_keys = ON")
            with db:
                yield db

    def books(self, query: str = ""):
        with self.connect() as db:
            return [
                dict(row)
                for row in db.execute(
                    "SELECT * FROM book WHERE instr(lower(title || ' ' || author),lower(?)) > 0 ORDER BY title",
                    (query.strip(),),
                )
            ]

    @staticmethod
    def required(row):
        if row is None:
            raise HTTPException(404, "Record not found.")
        return dict(row)

    def book(self, book_id: str):
        with self.connect() as db:
            book = self.required(
                db.execute("SELECT * FROM book WHERE id=?", (book_id,)).fetchone()
            )
            locations = db.execute(
                "SELECT b.id,b.name FROM branch b JOIN stock s ON b.id=s.branch_id WHERE s.book_id=? ORDER BY b.name",
                (book_id,),
            )
            return {**book, "branches": [dict(row) for row in locations]}

    def inventory(self, book_id: str, branch_id: str):
        with self.connect() as db:
            return self.required(
                db.execute(
                    """SELECT book_id, branch_id, available, b.title, b.author, b.edition, p.name AS branch_name
                   FROM stock JOIN book b ON b.id=book_id JOIN branch p ON p.id=branch_id
                   WHERE book_id=? AND branch_id=?""",
                    (book_id, branch_id),
                ).fetchone()
            )

    @staticmethod
    def _reservation(db, owner, reservation_id):
        return Store.required(
            db.execute(
                """SELECT r.id, book_id, title, branch_id, name AS branch_name, quantity, 'reserved' AS status
               FROM reservation r JOIN book b ON b.id=book_id JOIN branch p ON p.id=branch_id
               WHERE r.id=? AND owner=?""",
                (reservation_id, owner),
            ).fetchone()
        )

    def reservation(self, owner: str, reservation_id: str):
        with self.connect() as db:
            return self._reservation(db, owner, reservation_id)

    def reserve(self, owner, book_id, branch_id, quantity, request_id):
        with self.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            existing = db.execute(
                """SELECT id,book_id,branch_id,quantity FROM reservation WHERE owner=? AND request_id=?
                   UNION ALL SELECT NULL,book_id,branch_id,quantity FROM declined_reservation
                   WHERE owner=? AND request_id=?""", (owner, request_id, owner, request_id),
            ).fetchone()
            if existing:
                if tuple(existing)[1:] != (book_id, branch_id, quantity):
                    raise HTTPException(409, "This approval already identifies a different reservation.")
                if existing["id"] is None:
                    raise HTTPException(409, {"code": "insufficient_stock"})
                return self._reservation(db, owner, existing["id"])
            stock = db.execute(
                "UPDATE stock SET available=available-? WHERE book_id=? AND branch_id=? AND available>=?",
                (quantity, book_id, branch_id, quantity),
            )
            if stock.rowcount == 1:
                rid = uuid4().hex
                db.execute(
                    "INSERT INTO reservation VALUES (?,?,?,?,?,?)",
                    (rid, owner, request_id, quantity, book_id, branch_id),
                )
                return self._reservation(db, owner, rid)
            db.execute(
                "INSERT INTO declined_reservation(owner,request_id,book_id,branch_id,quantity) VALUES(?,?,?,?,?)",
                (owner, request_id, book_id, branch_id, quantity),
            )
        # Commit the negative outcome before returning the HTTP conflict.
        raise HTTPException(409, {"code": "insufficient_stock"})
