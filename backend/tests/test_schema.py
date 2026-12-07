"""init_db.sql (used by Docker) and the SQLAlchemy models must describe the same schema."""
from pathlib import Path

import pytest
from sqlalchemy import inspect, text

from app.db.database import Base, engine

pytestmark = pytest.mark.skipif(
    engine.dialect.name != "postgresql", reason="init_db.sql is PostgreSQL-specific"
)

INIT_SQL = Path(__file__).resolve().parents[1] / "init_db.sql"


def _columns(inspector, table):
    return {c["name"]: c["nullable"] for c in inspector.get_columns(table)}


def test_init_db_sql_matches_the_models():
    Base.metadata.drop_all(engine)
    with engine.begin() as conn:
        conn.exec_driver_sql(INIT_SQL.read_text(encoding="utf-8"))

    inspector = inspect(engine)
    assert set(inspector.get_table_names()) == set(Base.metadata.tables)

    for name, table in Base.metadata.tables.items():
        expected = {c.name: c.nullable for c in table.columns}
        assert _columns(inspector, name) == expected, name

    with engine.begin() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE; CREATE SCHEMA public;"))
