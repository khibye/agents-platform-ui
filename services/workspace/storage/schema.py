from sqlalchemy import CheckConstraint, Column, Integer, JSON, LargeBinary, MetaData, String, Table

schema = MetaData()
versions = Table("workspace_migrations", schema, Column("revision", Integer, primary_key=True))
preferences = Table(
    "workspace_preferences", schema,
    Column("owner", String(512), primary_key=True),
    Column("language", String(2), nullable=False),
    Column("appearance", String(8), nullable=False),
    Column("revision", Integer, nullable=False),
    CheckConstraint("language IN ('en','he')", name="valid_language"),
    CheckConstraint("appearance IN ('light','dark')", name="valid_appearance"),
    CheckConstraint("revision >= 0", name="valid_revision"),
)
mcp_connections = Table(
    "workspace_mcp_connections", schema,
    Column("id", String(36), primary_key=True),
    Column("owner", String(512), nullable=False),
    Column("owner_upn", String(512)),
    Column("definition", JSON, nullable=False),
)
mcp_credentials = Table(
    "workspace_mcp_credentials", schema,
    Column("connection_id", String(36), primary_key=True),
    Column("subject", String(512), primary_key=True),
    Column("binding", String(64), nullable=False),
    Column("ciphertext", LargeBinary, nullable=False),
)
