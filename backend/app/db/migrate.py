import logging
from sqlalchemy import text
from app.db.database import engine

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("db_migration")

def run_migrations():
    """
    Applies schema updates on the active PostgreSQL connection to add new media columns.
    Ensures backward compatibility by checking column existence.
    """
    logger.info("Connecting to database and running media intelligence schema updates...")

    migrations = [
        "ALTER TABLE posts ADD COLUMN IF NOT EXISTS media_type TEXT;",
        "ALTER TABLE posts ADD COLUMN IF NOT EXISTS media_summary TEXT;",
        "ALTER TABLE posts ADD COLUMN IF NOT EXISTS media_tags VARCHAR(255)[];",  # ARRAY(VARCHAR) in Postgres
        "ALTER TABLE posts ADD COLUMN IF NOT EXISTS transcript TEXT;"
    ]

    try:
        with engine.begin() as conn:
            for sql in migrations:
                logger.info(f"Executing: {sql}")
                conn.execute(text(sql))
        logger.info("Database schema migration successfully completed.")
    except Exception as e:
        logger.error(f"Migration failed or database not reachable: {e}. Confirm your database is active.")

if __name__ == "__main__":
    run_migrations()
