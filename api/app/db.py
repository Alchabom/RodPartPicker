import ssl
from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, HTTPException
from sqlalchemy import URL, Engine, create_engine
from sqlalchemy.exc import IntegrityError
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
    """A TLS context verifying the server against DB_SSL_CA, or None (plain
    TCP) when it's empty. Shared by the engine and app.migrate."""
    ca = settings.DB_SSL_CA.strip()
    if not ca:
        return None
    if "BEGIN CERTIFICATE" in ca:
        return ssl.create_default_context(cadata=ca)
    return ssl.create_default_context(cafile=ca)


def make_engine(db_name: str) -> Engine:
    # Pin the session time zone so TIMESTAMP columns read and write UTC
    connect_args: dict[str, object] = {"init_command": "SET time_zone = '+00:00'"}
    if (context := ssl_context()) is not None:
        connect_args["ssl"] = context
    return create_engine(
        make_url(db_name),
        pool_pre_ping=True,
        pool_size=settings.DB_POOL_SIZE,
        max_overflow=settings.DB_MAX_OVERFLOW,
        # Replace connections before hosted MySQL drops them as idle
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


# MySQL error codes carried by IntegrityError
FOREIGN_KEY_VIOLATION = 1452
DUPLICATE_KEY = 1062


def commit_or_raise(db: Session, errors: dict[int, tuple[int, str]]) -> None:
    """Commit, turning a listed MySQL IntegrityError code into an HTTP error.

    `errors` maps an error code to (status, detail). Other errors re-raise.
    """
    try:
        db.commit()
    except IntegrityError as e:
        db.rollback()
        if (mapped := errors.get(e.orig.args[0])) is not None:
            raise HTTPException(*mapped) from e
        raise
