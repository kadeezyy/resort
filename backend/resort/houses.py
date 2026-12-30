from http import HTTPStatus
from typing import Annotated

from fastapi import APIRouter
from pydantic import Field, StringConstraints
from sqlalchemy import select
from sqlalchemy.orm import Mapped, Session, mapped_column

from resort.api_model import ApiModel
from resort.database import Base, DatabaseSession
from resort.violations import Violation

MAX_CAPACITY = 50
MAX_PRICE = 1_000_000_000
PRICE_NOT_SET = 0

BlockReason = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
Note = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]

router = APIRouter(prefix="/api/houses")


class House(Base):
    __tablename__ = "houses"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    rooms: Mapped[int]
    capacity: Mapped[int]
    price_per_night: Mapped[int]
    # A house with a reason is blocked: it takes no new bookings until the reason is removed.
    block_reason: Mapped[str | None]
    # Minor things that do not prevent new bookings.
    note: Mapped[str | None]


class HouseTerms(ApiModel):
    capacity: int = Field(ge=1, le=MAX_CAPACITY)
    price_per_night: int = Field(ge=0, le=MAX_PRICE)


class HouseView(HouseTerms):
    id: int
    name: str
    rooms: int
    block_reason: str | None
    note: str | None


class HouseBlock(ApiModel):
    reason: BlockReason


class HouseNote(ApiModel):
    note: Note


def find_house(house_id: int, session: Session) -> House:
    house = session.get(House, house_id)
    if house is None:
        raise Violation.HOUSE_NOT_FOUND.error()
    return house


@router.get("", response_model=list[HouseView])
def list_houses(session: DatabaseSession):
    return session.scalars(select(House).order_by(House.id)).all()


@router.put("/{house_id}/block", response_model=HouseView)
def block_house(house_id: int, block: HouseBlock, session: DatabaseSession):
    house = find_house(house_id, session)
    house.block_reason = block.reason
    session.commit()

    return house


@router.delete("/{house_id}/block", status_code=HTTPStatus.NO_CONTENT)
def unblock_house(house_id: int, session: DatabaseSession):
    find_house(house_id, session).block_reason = None
    session.commit()


@router.put("/{house_id}/note", response_model=HouseView)
def change_note(house_id: int, request: HouseNote, session: DatabaseSession):
    house = find_house(house_id, session)
    house.note = request.note or None
    session.commit()

    return house
