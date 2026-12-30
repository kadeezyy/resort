from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from resort import booking_moves, bookings, houses, price_changes
from resort.bookings import price_unpriced_nights
from resort.database import Base, engine
from resort.database_updates import update_old_database
from resort.initial_houses import add_initial_houses

INTERFACE_DIRECTORY = "interface"


@asynccontextmanager
async def prepare_database(_: FastAPI) -> AsyncIterator[None]:
    with engine.begin() as connection:
        Base.metadata.create_all(connection)
        update_old_database(connection)
    with Session(engine) as session:
        add_initial_houses(session)
        price_unpriced_nights(session)
        session.commit()
    yield


app = FastAPI(title="Resort booking", lifespan=prepare_database)
app.include_router(houses.router)
app.include_router(price_changes.router)
app.include_router(bookings.router)
app.include_router(booking_moves.router)
app.mount("/", StaticFiles(directory=INTERFACE_DIRECTORY, html=True, check_dir=False))
