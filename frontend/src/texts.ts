import { isPriceSet, paymentStateOf, remainingPaymentOf, totalPriceOf } from "./payment";
import type { Booking, House, PricePeriod } from "./resortApi";
import { formatDate, formatDayAndMonth, formatShortDate, MAX_NIGHTS, type Stay, today } from "./stay";

const SEATS_BY_PLURAL_FORM: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: "место",
  few: "места",
};
const MANY_SEATS = "мест";
const PRICE_NOT_SET = "цена не задана";
const BLOCKED = "заблокирован";
const russianPlurals = new Intl.PluralRules("ru-RU");

export function formatStay(stay: Stay): string {
  return `${formatDate(stay.checkIn)} – ${formatDate(stay.checkOut)}`;
}

export function formatPeriod({ firstDay, lastDay }: PricePeriod): string {
  return firstDay === lastDay ? formatDate(firstDay) : `${formatDate(firstDay)} – ${formatDate(lastDay)}`;
}

function formatAmount(amount: number): string {
  return amount.toLocaleString("ru-RU");
}

function formatPrice(price: number): string {
  return price === 0 ? PRICE_NOT_SET : `${formatAmount(price)} за ночь`;
}

function formatSeats(count: number): string {
  return `${count} ${SEATS_BY_PLURAL_FORM[russianPlurals.select(count)] ?? MANY_SEATS}`;
}

/** Nights of the same price are counted together: 2 × 3 500 + 1 × 5 000. */
function formatNightPrices(nightPrices: number[]): string {
  const nightsByPrice = new Map<number, number>();
  for (const price of nightPrices) {
    nightsByPrice.set(price, (nightsByPrice.get(price) ?? 0) + 1);
  }
  return [...nightsByPrice].map(([price, nights]) => `${nights} × ${formatAmount(price)}`).join(" + ");
}

function formatRemainingPayment(remainingPayment: number): string {
  if (remainingPayment === 0) {
    return "Оплачено полностью";
  }
  return remainingPayment < 0
    ? `Переплата: ${formatAmount(-remainingPayment)}`
    : `Осталось заплатить: ${formatAmount(remainingPayment)}`;
}

function formatGuestStay(booking: Booking): string {
  return `${booking.guestName}, ${formatStay(booking)}`;
}

function formatMove(booking: Booking, displacedBookings: Booking[], formerHouse: string, newHouse: string): string {
  const lines = [
    displacedBookings.length > 0 ? "Поменять брони местами?" : "Перенести бронь?",
    `${formerHouse} → ${newHouse}: ${formatGuestStay(booking)}`,
    ...displacedBookings.map((displaced) => `${newHouse} → ${formerHouse}: ${formatGuestStay(displaced)}`),
    "Даты и стоимость останутся прежними.",
  ];
  return lines.join("\n");
}

function surnameOf(booking: Booking): string {
  return booking.guestName.split(" ")[0];
}

function formatLeaving(booking: Booking): string {
  return `выезд: ${surnameOf(booking)}`;
}

function formatHouseState(house: House, booking?: Booking, leavingBooking?: Booking): string {
  if (booking) return `${surnameOf(booking)} до ${formatShortDate(booking.checkOut)}`;
  if (house.blockReason) return BLOCKED;
  return leavingBooking ? formatLeaving(leavingBooking) : `${formatSeats(house.capacity)}, свободно`;
}

function formatShortPayment(booking: Booking): string {
  const remainingPayment = remainingPaymentOf(booking);

  if (paymentStateOf(booking) === "price-not-set") return PRICE_NOT_SET;
  if (remainingPayment === 0) return "оплачено";
  return remainingPayment < 0 ? `лишние ${formatAmount(-remainingPayment)}` : formatAmount(remainingPayment);
}

export const TEXTS = {
  title: "Бронирование номеров",
  chartView: "Шахматка",
  planView: "План",
  bookings: "Брони",
  pricesView: "Цены",

  house: "Номер",
  free: "свободно",
  occupied: "занято",
  chosen: "выбрано",
  leaving: "выезд, можно заселить",
  seats: formatSeats,
  shortPrice: (price: number) => (price === 0 ? "без цены" : formatPrice(price)),
  houseState: formatHouseState,
  amount: formatAmount,
  offeredHouse: (house: House) =>
    `${house.name}, ${formatSeats(house.capacity)}${house.blockReason ? `, ${BLOCKED}` : ""}`,
  houseSummary: (house: House) => `Комнат: ${house.rooms}, ${formatSeats(house.capacity)}`,
  priceOfDay: (day: string, price: number) => `На ${formatDayAndMonth(day)}: ${formatPrice(price)}`,
  houseBookings: "Все брони номера",

  weekdays: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
  today: "Сегодня",
  previousWeek: "На неделю назад",
  nextWeek: "На неделю вперёд",
  previousMonth: "Предыдущий месяц",
  nextMonth: "Следующий месяц",
  previousDay: "Предыдущий день",
  nextDay: "Следующий день",
  period: (firstDay: string, lastDay: string) => `${formatDayAndMonth(firstDay)} – ${formatDayAndMonth(lastDay)}`,
  dayTitle: (day: string) => (day === today() ? `Сегодня, ${formatDayAndMonth(day)}` : formatDayAndMonth(day)),
  shortStay: (stay: Stay) => `${formatShortDate(stay.checkIn)} – ${formatShortDate(stay.checkOut)}`,

  paid: "оплачено",
  partlyPaid: "внесена часть",
  unpaid: "без предоплаты",
  priceNotSet: PRICE_NOT_SET,
  chartHint: "Новая бронь: нажмите в строке номера день заезда, затем день выезда. Число на брони: сколько осталось заплатить. Чтобы перенести бронь, перетащите её на строку другого номера.",
  houseDay: (house: House, day: string) => `${house.name}, ${formatDayAndMonth(day)}`,
  surname: surnameOf,
  bookingSummary: formatGuestStay,

  arrivingToday: "Сегодня заезжают",
  leavingToday: "Сегодня выезжают",
  freeToday: "Свободны сегодня",
  nobody: "Никто",
  noFreeHouses: "Свободных номеров нет",

  plan: "План номеров",
  hall: "Зал",
  entrance: "Вход",
  toilet: "Т",
  upperBuilding: "Корпус А",
  lowerBuilding: "Корпус Б",
  mainBuilding: "Главное здание",
  otherBuildings: "Отдельный дом и главное здание",
  freeHouses: (stay: Stay, freeCount: number, totalCount: number) =>
    `${formatStay(stay)}: свободно ${freeCount} из ${totalCount}`,
  pricesOfDay: (day: string) => `Цены за ночь на ${formatDayAndMonth(day)}`,
  freeHousesOfDay: (freeCount: number, totalCount: number) =>
    `Свободно ${freeCount} из ${totalCount}. Нажмите номер, чтобы забронировать.`,

  planHint: "Красная точка: блокировка, жёлтая: комментарий. Наведите на номер, чтобы прочитать. Правая кнопка мыши: добавить или изменить. Чтобы перенести бронь, перетащите занятый номер на другой. Оранжевый номер: гость выезжает в этот день, можно заселить следующего.",
  houseIssues: (house: House) => `${house.name}: комментарий и блокировка`,
  houseNote: "Комментарий без блокировки",
  houseNotePlaceholder: "Например: перегорела лампочка",
  noteOf: (note: string) => `Комментарий: ${note}`,
  blocked: BLOCKED,
  commonBlockReasons: [
    "Течёт труба",
    "Не работает слив",
    "Не работает туалет",
    "Нет горячей воды",
    "Нет воды",
    "Нет света",
    "Нет отопления",
    "Сломан замок",
    "Разбито окно",
    "Протекает крыша",
    "Насекомые",
    "Плановый ремонт",
  ],
  chooseBlockReasons: "Блокировка: отметьте одну или несколько причин",
  ownBlockReason: "Своя причина или подробности",
  blockHint: "Новые брони будут недоступны, пока проблема не устранена. Сделанные брони останутся.",
  blockHouse: "Заблокировать",
  problemFixed: "Проблема устранена",
  blockedHouses: "Заблокированные номера",
  allProblemsFixed: "Все проблемы устранены, номера снова доступны для брони.",
  close: "Закрыть",
  houseBlocked: (reason: string) => `Номер заблокирован: ${reason}`,

  calendarHint: "Новая бронь: нажмите день заезда, затем день выезда. Занятый день открывает его бронь.",
  freeDay: (day: string) => `${formatDate(day)}, свободно`,
  leavingDay: (day: string, booking: Booking) => `${formatDate(day)}, ${formatLeaving(booking)}, можно заселить`,
  occupiedDay: (day: string, booking: Booking) => `${formatDate(day)}, занято: ${booking.guestName}`,

  searchGuest: "Найти по фамилии или телефону",
  currentBookings: "Текущие",
  owingBookings: "Не оплачены",
  pastBookings: "Прошлые",
  totalDebt: "Гости должны доплатить",
  guest: "Клиент",
  dates: "Даты",
  total: "Всего",
  remaining: "Осталось",
  shortTotalPrice: (booking: Booking) => 
    isPriceSet(booking.nightPrices) ? formatAmount(totalPriceOf(booking.nightPrices)) : "–",
  shortPayment: formatShortPayment,
  stayingNow: "Живут сейчас",
  arrivingSoon: "Скоро приедут",
  alreadyLeft: "Уже выехали",
  nothingFound: "Броней не найдено.",
  noBookings: "Броней пока нет.",
  backToPlan: "Закрыть и вернуться к плану",

  newBooking: "Новая бронь",
  openedBooking: (house: House, booking: Booking) => `${house.name}, ${booking.guestName}`,
  checkIn: "Заезд",
  checkOut: "Выезд",
  guestName: "ФИО клиента",
  guestPhone: "Телефон",
  guestPhonePlaceholder: "+996 700 123 456",
  guestPhoneHint: "Только цифры, пробелы, скобки, дефис и + в начале",
  writeToWhatsApp: "Написать в WhatsApp",
  whatsAppNeedsPhone: "Чтобы написать, укажите телефон гостя.",
  whatsAppNeedsFullPhone: "Номер неполный или с ошибкой. Нужен код страны и все цифры, например +996 700 123 456.",
  prepayment: "Внесено",
  prepaymentPlaceholder: "0",
  priceRequired: "Чтобы увидеть остаток, укажите цену за ночь на вкладке «Цены».",
  nights: (nights: number) => `Ночей: ${nights}`,
  totalPrice: (nightPrices: number[]) =>
    `Стоимость: ${formatNightPrices(nightPrices)} = ${formatAmount(totalPriceOf(nightPrices))}`,
  prepaymentOf: (prepayment: number, totalPrice: number) =>
    `Внесено ${formatAmount(prepayment)} из ${formatAmount(totalPrice)}`,
  prepaymentWithoutPrice: (prepayment: number) => `Внесено ${formatAmount(prepayment)}`,
  remainingPayment: formatRemainingPayment,
  book: "Забронировать",
  save: "Сохранить",
  cancelBooking: "Отменить бронь",
  datesOccupied: "Номер занят на выбранные даты",
  stayTooLong: `Бронь не может быть длиннее ${MAX_NIGHTS} ночей. Проверьте год в датах.`,
  confirmMove: formatMove,
  confirmCancel: (booking: Booking) =>
    `Отменить бронь: ${booking.guestName}, ${formatStay(booking)}? Запись будет удалена.`,

  houses: "Номера",
  pricePerNight: "Обычная цена за ночь",
  capacity: "Мест",
  priceHint: "Новая цена действует для новых броней. Уже сделанные брони остаются по своей цене. При переходе на другой номер введённое сохранится само.",
  pricePeriodsTitle: "Цены на даты",
  pricePeriodsHint:
    "Нажмите в календаре первый день, затем последний, и введите цену. В остальные дни действует обычная цена.",
  specialPrice: "своя цена",
  calendarPrice: (price: number) => (price === 0 ? "–" : formatAmount(price)),
  newPricePeriod: "Новая цена",
  openedPricePeriod: "Изменить цену",
  savedPricePeriods: "Заданные даты",
  noPricePeriods: "На будущие даты своих цен нет, действует обычная.",
  periodFirstDay: "С",
  periodLastDay: "По включительно",
  periodPrice: "Цена за ночь в эти даты",
  deletePricePeriod: "Удалить",
  confirmDeletePeriod: (house: House, period: PricePeriod) =>
    `Удалить цену ${house.name} на ${formatPeriod(period)}? Сделанные брони сохранят свою стоимость.`,

  requestFailed: "Не удалось выполнить запрос. Проверьте заполнение полей.",
  serverUnavailable: "Сервер не отвечает. Проверьте подключение к интернету.",
};
