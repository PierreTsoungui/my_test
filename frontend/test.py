#pip install alembic
#alembic>=1.20.1,<1.21
#alembic/env.py.
from app.core.database import Base

# Alle SQLAlchemy-Modelle importieren,
# damit sie in Base.metadata registriert werden.
from app.models import *  # beispielhaft

target_metadata = Base.metadata
def run_migrations_online() -> None:
    with engine.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )

        with context.begin_transaction():
            context.run_migrations()