import os
from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends
from psycopg.errors import ExclusionViolation
from sqlalchemy import DDL, create_engine, event
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import DeclarativeBase, Session

from resort.violations import Violation

engine = create_engine(os.environ["DATABASE_URL"])


class Base(DeclarativeBase):
    pass


# Lets the overlap constraint on bookings combine "same house" with "crossing dates".
event.listen(Base.metadata, "before_create", DDL("CREATE EXTENSION IF NOT EXISTS btree_gist"))


def open_session() -> Iterator[Session]:
    with Session(engine) as session:
        yield session


DatabaseSession = Annotated[Session, Depends(open_session)]


def flush_without_overlap(session: Session, violation: Violation) -> None:
    try:
        session.flush()
    except IntegrityError as error:
        if isinstance(error.orig, ExclusionViolation):
            raise violation.error() from error
        raise
