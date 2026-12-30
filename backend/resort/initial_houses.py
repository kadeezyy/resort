from sqlalchemy import select
from sqlalchemy.orm import Session

from resort.houses import PRICE_NOT_SET, House

TWO_ROOM_HOUSE_NUMBERS = range(1, 9)


def add_initial_houses(session: Session) -> None:
    if session.scalars(select(House).limit(1)).first():
        return

    session.add_all(
        House(id=number, name=f"№{number}", rooms=2, capacity=2, price_per_night=PRICE_NOT_SET)
        for number in TWO_ROOM_HOUSE_NUMBERS
    )
    session.add(House(id=9, name="№9", rooms=3, capacity=6, price_per_night=PRICE_NOT_SET))
    session.add(House(id=10, name="VIP", rooms=1, capacity=2, price_per_night=PRICE_NOT_SET))
    session.commit()
