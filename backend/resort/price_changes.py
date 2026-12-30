from datetime import date
from http import HTTPStatus

from fastapi import APIRouter
from pydantic import Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from resort.api_model import ApiModel
from resort.bookings import price_unpriced_nights
from resort.database import DatabaseSession, flush_without_overlap
from resort.houses import MAX_PRICE, HouseTerms, HouseView, find_house
from resort.price_periods import PricePeriod
from resort.violations import Violation

router = APIRouter(prefix="/api")


class PricePeriodRequest(ApiModel):
    house_id: int
    first_day: date
    last_day: date
    price_per_night: int = Field(ge=1, le=MAX_PRICE)


class PricePeriodView(PricePeriodRequest):
    id: int


@router.put("/houses/{house_id}", response_model=HouseView)
def change_house_terms(house_id: int, terms: HouseTerms, session: DatabaseSession):
    house = find_house(house_id, session)

    house.capacity = terms.capacity
    house.price_per_night = terms.price_per_night
    commit_prices(session)

    return house


@router.get("/price-periods", response_model=list[PricePeriodView])
def list_price_periods(session: DatabaseSession):
    return session.scalars(select(PricePeriod).order_by(PricePeriod.first_day)).all()


@router.post("/price-periods", response_model=PricePeriodView, status_code=HTTPStatus.CREATED)
def add_price_period(request: PricePeriodRequest, session: DatabaseSession):
    check_period(request, session)

    period = PricePeriod(**request.model_dump())
    session.add(period)
    commit_prices(session)

    return period


@router.put("/price-periods/{period_id}", response_model=PricePeriodView)
def change_price_period(period_id: int, request: PricePeriodRequest, session: DatabaseSession):
    period = find_price_period(period_id, session)
    check_period(request, session)

    for field_name, value in request.model_dump().items():
        setattr(period, field_name, value)
    commit_prices(session)

    return period


@router.delete("/price-periods/{period_id}", status_code=HTTPStatus.NO_CONTENT)
def delete_price_period(period_id: int, session: DatabaseSession):
    session.delete(find_price_period(period_id, session))
    session.commit()


def find_price_period(period_id: int, session: Session) -> PricePeriod:
    period = session.get(PricePeriod, period_id)
    if period is None:
        raise Violation.PRICE_PERIOD_NOT_FOUND.error()
    return period


def check_period(request: PricePeriodRequest, session: Session) -> None:
    find_house(request.house_id, session)

    if request.last_day < request.first_day:
        raise Violation.LAST_DAY_BEFORE_FIRST.error()


def commit_prices(session: Session) -> None:
    flush_without_overlap(session, Violation.PRICE_PERIODS_OVERLAP)
    price_unpriced_nights(session)
    session.commit()
