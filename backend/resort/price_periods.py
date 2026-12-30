from datetime import date, timedelta

from sqlalchemy import ForeignKey, select, text
from sqlalchemy.dialects.postgresql import ExcludeConstraint
from sqlalchemy.orm import Mapped, Session, mapped_column

from resort.database import Base
from resort.houses import House


class PricePeriod(Base):
    """Dates when a house has a special price, both ends included."""

    __tablename__ = "house_price_periods"
    __table_args__ = (
        ExcludeConstraint(
            ("house_id", "="),
            (text("daterange(first_day, last_day, '[]')"), "&&"),
            name="house_price_periods_do_not_overlap",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    house_id: Mapped[int] = mapped_column(ForeignKey("houses.id"))
    first_day: Mapped[date]
    last_day: Mapped[date]
    price_per_night: Mapped[int]


def nights_between(check_in: date, check_out: date) -> list[date]:
    return [check_in + timedelta(days=number) for number in range((check_out - check_in).days)]


def find_current_prices(house: House, nights: list[date], session: Session) -> list[int]:
    periods = session.scalars(
        select(PricePeriod).where(
            PricePeriod.house_id == house.id,
            PricePeriod.first_day <= nights[-1],
            PricePeriod.last_day >= nights[0],
        )
    ).all()

    return [
        next(
            (period.price_per_night for period in periods if period.first_day <= night <= period.last_day),
            house.price_per_night,
        )
        for night in nights
    ]
