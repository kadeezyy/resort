from fastapi import APIRouter
from sqlalchemy import select
from sqlalchemy.orm import Session

from resort.api_model import ApiModel
from resort.bookings import Booking, BookingView, check_not_blocked, find_booking, price_unpriced_nights
from resort.database import DatabaseSession, flush_without_overlap
from resort.violations import Violation

router = APIRouter(prefix="/api/bookings")


class BookingMove(ApiModel):
    house_id: int


@router.put("/{booking_id}/house", response_model=BookingView)
def move_booking(booking_id: int, move: BookingMove, session: DatabaseSession):
    """Moves a booking to another house. Bookings that take its dates there go to its former house."""
    booking = find_booking(booking_id, session)
    displaced_bookings = find_displaced_bookings(booking, move.house_id, session)

    check_not_blocked(move.house_id, session)
    if displaced_bookings:
        check_not_blocked(booking.house_id, session)

    swap_houses(booking, displaced_bookings, move.house_id, session)
    price_unpriced_nights(session)
    session.commit()

    return booking


def find_displaced_bookings(booking: Booking, house_id: int, session: Session) -> list[Booking]:
    return list(
        session.scalars(
            select(Booking).where(
                Booking.id != booking.id,
                Booking.house_id == house_id,
                Booking.check_in < booking.check_out,
                Booking.check_out > booking.check_in,
            )
        )
    )


def swap_houses(booking: Booking, displaced_bookings: list[Booking], house_id: int, session: Session) -> None:
    former_house_id = booking.house_id
    check_out = booking.check_out

    # The database forbids crossing dates at every step, and a stay without nights crosses nothing.
    booking.check_out = booking.check_in
    session.flush()

    for displaced_booking in displaced_bookings:
        displaced_booking.house_id = former_house_id
    flush_without_overlap(session, Violation.SWAP_IMPOSSIBLE)

    booking.house_id = house_id
    booking.check_out = check_out
    flush_without_overlap(session, Violation.DATES_OCCUPIED)
