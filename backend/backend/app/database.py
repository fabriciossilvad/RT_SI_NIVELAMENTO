import os

from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import DeclarativeBase, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./app.db")

engine_kwargs = {}
if DATABASE_URL.startswith("sqlite"):
    engine_kwargs["connect_args"] = {"check_same_thread": False}

engine = create_engine(DATABASE_URL, **engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def garantir_colunas_legadas() -> None:
    """Aplica a pequena migração necessária em bancos criados antes do status do B.O."""
    inspector = inspect(engine)
    if "boletins_ocorrencia" not in inspector.get_table_names():
        return
    colunas = {coluna["name"] for coluna in inspector.get_columns("boletins_ocorrencia")}
    if "status_ocorrencia" not in colunas:
        with engine.begin() as connection:
            connection.exec_driver_sql(
                "ALTER TABLE boletins_ocorrencia "
                "ADD COLUMN status_ocorrencia VARCHAR(10) NOT NULL DEFAULT 'aberto'"
            )


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
