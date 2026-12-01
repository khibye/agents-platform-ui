from sqlalchemy import CheckConstraint, Column, Integer, MetaData, String, Table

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
