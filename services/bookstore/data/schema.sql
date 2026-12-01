CREATE TABLE IF NOT EXISTS book (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, author TEXT NOT NULL, edition TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS branch (id TEXT PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS stock (
    book_id TEXT REFERENCES book(id), branch_id TEXT REFERENCES branch(id),
    available INTEGER NOT NULL CHECK (available >= 0), PRIMARY KEY (book_id, branch_id)
);
CREATE TABLE IF NOT EXISTS reservation (
    id TEXT PRIMARY KEY, owner TEXT NOT NULL, request_id TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0), book_id TEXT, branch_id TEXT,
    FOREIGN KEY (book_id, branch_id) REFERENCES stock(book_id, branch_id),
    UNIQUE (owner, request_id)
);
CREATE TABLE IF NOT EXISTS declined_reservation (
    owner TEXT NOT NULL, request_id TEXT NOT NULL,
    book_id TEXT NOT NULL, branch_id TEXT NOT NULL, quantity INTEGER NOT NULL,
    PRIMARY KEY (owner, request_id)
);
INSERT OR IGNORE INTO book VALUES
    ('piranesi', 'Piranesi', 'Susanna Clarke', 'Hardcover'),
    ('invisible-cities', 'Invisible Cities', 'Italo Calvino', 'Paperback'),
    ('left-hand', 'The Left Hand of Darkness', 'Ursula K. Le Guin', 'Paperback');
INSERT OR IGNORE INTO branch VALUES ('central', 'Central'), ('north', 'North'), ('west', 'West');
INSERT OR IGNORE INTO stock VALUES ('piranesi','central',4), ('piranesi','north',2), ('piranesi','west',3),
    ('invisible-cities','central',6), ('invisible-cities','north',0), ('left-hand','north',1);
