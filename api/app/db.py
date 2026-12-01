import ssl
from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends
from sqlalchemy import URL, Engine, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings


def make_url(db_name: str) -> URL:
    return URL.create(
        drivername="mysql+pymysql",
        username=settings.DB_USER,
        password=settings.DB_PASSWORD,
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        database=db_name,
    )


def ssl_context() -> ssl.SSLContext | None:
    """A TLS context that verifies the server against DB_SSL_CA, or None for
    plain TCP when DB_SSL_CA is empty. Shared by the engine and app.migrate."""
    ca = settings.DB_SSL_CA.strip()
    if not ca:
        return None
    if "BEGIN CERTIFICATE" in ca:
        return ssl.create_default_context(cadata=ca)
    return ssl.create_default_context(cafile=ca)


def make_engine(db_name: str) -> Engine:
    # TIMESTAMP columns are converted using the session time zone; pin it to
    # UTC so the API reads and writes UTC whatever the server's zone is.
    connect_args: dict = {"init_command": "SET time_zone = '+00:00'"}
    if (context := ssl_context()) is not None:
        connect_args["ssl"] = context
    return create_engine(
        make_url(db_name),
        pool_pre_ping=True,
        pool_size=settings.DB_POOL_SIZE,
        max_overflow=settings.DB_MAX_OVERFLOW,
        # Hosted MySQL drops idle connections; replace them before it does
        pool_recycle=280,
        connect_args=connect_args,
    )


engine = make_engine(settings.DB_NAME)

SessionLocal = sessionmaker(bind=engine)


def get_db() -> Iterator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


DbSession = Annotated[Session, Depends(get_db)]


class Base(DeclarativeBase):
    pass
