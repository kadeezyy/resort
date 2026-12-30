from enum import Enum
from http import HTTPStatus

from fastapi import HTTPException


class Violation(Enum):
    HOUSE_NOT_FOUND = (HTTPStatus.NOT_FOUND, "Номер не найден")
    HOUSE_BLOCKED = (HTTPStatus.CONFLICT, "Номер заблокирован, новые брони недоступны")
    BOOKING_NOT_FOUND = (HTTPStatus.NOT_FOUND, "Бронь не найдена")
    CHECK_OUT_NOT_AFTER_CHECK_IN = (HTTPStatus.BAD_REQUEST, "Дата выезда должна быть позже даты заезда")
    DATES_OCCUPIED = (HTTPStatus.CONFLICT, "Номер уже занят на эти даты")
    SWAP_IMPOSSIBLE = (HTTPStatus.CONFLICT, "Поменять брони местами нельзя: встречная бронь пересекается по датам с другой бронью")
    STAY_TOO_LONG = (HTTPStatus.BAD_REQUEST, "Бронь не может быть длиннее 365 ночей")
    PRICE_PERIOD_NOT_FOUND = (HTTPStatus.NOT_FOUND, "Период не найден")
    LAST_DAY_BEFORE_FIRST = (HTTPStatus.BAD_REQUEST, "Последний день периода раньше первого")
    PRICE_PERIODS_OVERLAP = (HTTPStatus.CONFLICT, "На эти даты у номера уже задана цена")

    def __init__(self, status: HTTPStatus, message: str):
        self.status = status
        self.message = message

    def error(self) -> HTTPException:
        return HTTPException(self.status, self.message)
