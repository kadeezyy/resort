export const VIOLATIONS = {
  serviceNotConfigured: { status: 503, message: "Не заданы логин и пароль программы" },
  addressNotFound: { status: 404, message: "Такого действия нет" },
  invalidFields: { status: 400, message: "Проверьте заполнение полей" },
  houseNotFound: { status: 404, message: "Номер не найден" },
  houseBlocked: { status: 409, message: "Номер заблокирован, новые брони недоступны" },
  bookingNotFound: { status: 404, message: "Бронь не найдена" },
  checkOutNotAfterCheckIn: { status: 400, message: "Дата выезда должна быть позже даты заезда" },
  datesOccupied: { status: 409, message: "Номер уже занят на эти даты" },
  swapImpossible: {
    status: 409,
    message: "Поменять брони местами нельзя: встречная бронь пересекается по датам с другой бронью",
  },
  stayTooLong: { status: 400, message: "Бронь не может быть длиннее 365 ночей" },
  pricePeriodNotFound: { status: 404, message: "Период не найден" },
  lastDayBeforeFirst: { status: 400, message: "Последний день периода раньше первого" },
  pricePeriodsOverlap: { status: 409, message: "На эти даты у номера уже задана цена" },
} as const;

export type Violation = (typeof VIOLATIONS)[keyof typeof VIOLATIONS];

export class ViolationError extends Error {
  readonly violation: Violation;

  constructor(violation: Violation) {
    super(violation.message);
    this.violation = violation;
  }
}

export function violationResponse({ status, message }: Violation): Response {
  return Response.json({ detail: message }, { status });
}
