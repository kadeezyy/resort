from datetime import date
from http import HTTPStatus
from typing import Annotated

from fastapi import APIRouter
from pydantic import Field, StringConstraints
from sqlalchemy import ForeignKey, Integer, select, text
from sqlalchemy.dialects.postgresql import ARRAY, ExcludeConstraint
from sqlalchemy.orm import Mapped, Session, mapped_column

from resort.api_model import ApiModel
from resort.database import Base, DatabaseSession, flush_without_overlap
from resort.houses import PRICE_NOT_SET, find_house
from resort.price_periods import find_current_prices, nights_between
from resort.violations import Violation

GuestName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
# Empty when the guest left no phone.
GuestPhone = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^(\+?[\d\s()\-]{5,30})?$")]

MAX_PREPAYMENT = 1_000_000_000
MAX_NIGHTS = 365

router = APIRouter(prefix="/api/bookings")


class Booking(Base):
    __tablename__ = "bookings"
    # A date range excludes its last day, so a new guest may arrive on the day the previous one leaves.
    __table_args__ = (
        ExcludeConstraint(
            ("house_id", "="),
            (text("daterange(check_in, check_out)"), "&&"),
            name="bookings_do_not_overlap",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    house_id: Mapped[int] = mapped_column(ForeignKey("houses.id"))
    check_in: Mapped[date]
    check_out: Mapped[date]
    guest_name: Mapped[str]
    guest_phone: Mapped[str]
    prepayment: Mapped[int]
    # One price for every night in turn, starting with the check-in night.
    night_prices: Mapped[list[int]] = mapped_column(ARRAY(Integer))

    def prices_by_night(self) -> dict[date, int]:
        return dict(zip(nights_between(self.check_in, self.check_out), self.night_prices))


class BookingRequest(ApiModel):
    house_id: int
    check_in: date
    check_out: date
    guest_name: GuestName
    guest_phone: GuestPhone
    prepayment: int = Field(ge=0, le=MAX_PREPAYMENT)


class BookingView(ApiModel):
    id: int
    house_id: int
    check_in: date
    check_out: date
    guest_name: str
    guest_phone: str
    prepayment: int
    night_prices: list[int]


@router.get("", response_model=list[BookingView])
def list_bookings(session: DatabaseSession):
    return session.scalars(select(Booking).order_by(Booking.check_in)).all()


@router.post("", response_model=BookingView, status_code=HTTPStatus.CREATED)
def create_booking(request: BookingRequest, session: DatabaseSession):
    check_dates(request)
    check_not_blocked(request.house_id, session)

    booking = Booking(**request.model_dump(), night_prices=price_nights(request, {}, session))
    session.add(booking)
    commit_booking(session)

    return booking


@router.put("/{booking_id}", response_model=BookingView)
def change_booking(booking_id: int, request: BookingRequest, session: DatabaseSession):
    booking = find_booking(booking_id, session)
    check_dates(request)

    # Priced before the booking changes: a query would write the new dates too early and miss the overlap message.
    night_prices = price_nights(request, booking.prices_by_night(), session)
    for field_name, value in request.model_dump().items():
        setattr(booking, field_name, value)
    booking.night_prices = night_prices
    commit_booking(session)

    return booking


@router.delete("/{booking_id}", status_code=HTTPStatus.NO_CONTENT)
def cancel_booking(booking_id: int, session: DatabaseSession):
    session.delete(find_booking(booking_id, session))
    session.commit()


def find_booking(booking_id: int, session: Session) -> Booking:
    booking = session.get(Booking, booking_id)
    if booking is None:
        raise Violation.BOOKING_NOT_FOUND.error()
    return booking


def check_dates(request: BookingRequest) -> None:
    if request.check_out <= request.check_in:
        raise Violation.CHECK_OUT_NOT_AFTER_CHECK_IN.error()
    if (request.check_out - request.check_in).days > MAX_NIGHTS:
        raise Violation.STAY_TOO_LONG.error()


def check_not_blocked(house_id: int, session: Session) -> None:
    if find_house(house_id, session).block_reason:
        raise Violation.HOUSE_BLOCKED.error()


def commit_booking(session: Session) -> None:
    flush_without_overlap(session, Violation.DATES_OCCUPIED)
    session.commit()


def price_nights(stay: BookingRequest | Booking, booked_prices: dict[date, int], session: Session) -> list[int]:
    """Nights booked earlier keep their prices, the others take the current ones."""
    house = find_house(stay.house_id, session)
    nights = nights_between(stay.check_in, stay.check_out)
    current_prices = find_current_prices(house, nights, session)

    return [booked_prices.get(night) or current_price for night, current_price in zip(nights, current_prices)]


def price_unpriced_nights(session: Session) -> None:
    """A night booked before it had a price takes the first price set."""
    unpriced_bookings = session.scalars(select(Booking).where(Booking.night_prices.contains([PRICE_NOT_SET]))).all()

    for booking in unpriced_bookings:
        booking.night_prices = price_nights(booking, booking.prices_by_night(), session)
