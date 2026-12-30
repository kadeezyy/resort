import type { Booking, BookingRequest } from "../frontend/src/resortApi";
import { countNights, MAX_NIGHTS, nightsOf, type Stay } from "../frontend/src/stay";
import { occupyNights, PRICE_UNPRICED_NIGHTS } from "./bookedNights";
import { checkNotBlocked, findHouse } from "./houses";
import { readDate, readText, readWholeNumber, requireValid, type RequestFields } from "./requestFields";
import { VIOLATIONS, ViolationError } from "./violations";

const MAX_GUEST_NAME_LENGTH = 200;
const MAX_GUEST_PHONE_LENGTH = 31;
// Empty when the guest left no phone.
const GUEST_PHONE = /^(\+?[\d\s()-]{5,30})?$/;
const MAX_PREPAYMENT = 1_000_000_000;

const SELECT_BOOKINGS = `
  SELECT id,
         house_id AS houseId,
         check_in AS checkIn,
         check_out AS checkOut,
         guest_name AS guestName,
         guest_phone AS guestPhone,
         prepayment,
         (SELECT json_group_array(price)
          FROM (SELECT price FROM booked_nights WHERE booking_id = bookings.id ORDER BY night)) AS nightPrices
  FROM bookings`;
const SELECT_ALL_BOOKINGS = `${SELECT_BOOKINGS} ORDER BY check_in`;
export const SELECT_BOOKING = `${SELECT_BOOKINGS} WHERE id = ?`;
const SELECT_ADDED_BOOKING = `${SELECT_BOOKINGS} WHERE id = (SELECT max(id) FROM bookings)`;

const INSERT_BOOKING = `
  INSERT INTO bookings (house_id, check_in, check_out, guest_name, guest_phone, prepayment)
  VALUES (?, ?, ?, ?, ?, ?)`;
const INSERT_NIGHTS_OF_ADDED_BOOKING = `
  INSERT INTO booked_nights (booking_id, house_id, night)
  SELECT bookings.id, bookings.house_id, stay_nights.value
  FROM bookings, json_each(?) AS stay_nights
  WHERE bookings.id = (SELECT max(id) FROM bookings)`;

const UPDATE_BOOKING = `
  UPDATE bookings
  SET house_id = ?, check_in = ?, check_out = ?, guest_name = ?, guest_phone = ?, prepayment = ?
  WHERE id = ?`;
const DELETE_CANCELLED_NIGHTS = "DELETE FROM booked_nights WHERE booking_id = ? AND (night < ? OR night >= ?)";
export const UPDATE_HOUSE_OF_NIGHTS = "UPDATE booked_nights SET house_id = ? WHERE booking_id = ?";
const INSERT_ADDED_NIGHTS = `
  INSERT INTO booked_nights (booking_id, house_id, night)
  SELECT bookings.id, bookings.house_id, stay_nights.value
  FROM bookings, json_each(?) AS stay_nights
  WHERE bookings.id = ?
  ON CONFLICT (booking_id, night) DO NOTHING`;

const DELETE_BOOKING = "DELETE FROM bookings WHERE id = ? RETURNING id";

/** SQLite has no arrays, so the prices come as JSON text. */
export type BookingRow = Omit<Booking, "nightPrices"> & { nightPrices: string };

export async function listBookings(database: D1Database): Promise<Booking[]> {
  return (await database.prepare(SELECT_ALL_BOOKINGS).all<BookingRow>()).results.map(toBooking);
}

export async function createBooking(database: D1Database, fields: RequestFields): Promise<Booking> {
  const request = readBooking(fields);
  await checkNotBlocked(database, request.houseId);

  const results = await occupyNights<BookingRow>(
    database,
    [
      database.prepare(INSERT_BOOKING).bind(...bookingValues(request)),
      database.prepare(INSERT_NIGHTS_OF_ADDED_BOOKING).bind(JSON.stringify(nightsOf(request))),
      database.prepare(PRICE_UNPRICED_NIGHTS),
      database.prepare(SELECT_ADDED_BOOKING),
    ],
    VIOLATIONS.datesOccupied,
  );
  return readChangedBooking(results);
}

/** Nights booked earlier keep their prices, the added ones take the current ones. */
export async function changeBooking(
  database: D1Database,
  bookingId: number,
  fields: RequestFields,
): Promise<Booking> {
  const request = readBooking(fields);
  await findBooking(database, bookingId);
  await findHouse(database, request.houseId);

  const results = await occupyNights<BookingRow>(
    database,
    [
      database.prepare(UPDATE_BOOKING).bind(...bookingValues(request), bookingId),
      database.prepare(DELETE_CANCELLED_NIGHTS).bind(bookingId, request.checkIn, request.checkOut),
      database.prepare(UPDATE_HOUSE_OF_NIGHTS).bind(request.houseId, bookingId),
      database.prepare(INSERT_ADDED_NIGHTS).bind(JSON.stringify(nightsOf(request)), bookingId),
      database.prepare(PRICE_UNPRICED_NIGHTS),
      database.prepare(SELECT_BOOKING).bind(bookingId),
    ],
    VIOLATIONS.datesOccupied,
  );
  return readChangedBooking(results);
}

export async function cancelBooking(database: D1Database, bookingId: number): Promise<void> {
  if (!(await database.prepare(DELETE_BOOKING).bind(bookingId).first())) {
    throw new ViolationError(VIOLATIONS.bookingNotFound);
  }
}

export async function findBooking(database: D1Database, bookingId: number): Promise<Booking> {
  const row = await database.prepare(SELECT_BOOKING).bind(bookingId).first<BookingRow>();
  if (!row) {
    throw new ViolationError(VIOLATIONS.bookingNotFound);
  }
  return toBooking(row);
}

/** The changed booking is selected by the last statement. It is gone when someone cancels it at the same moment. */
export function readChangedBooking(results: D1Result<BookingRow>[]): Booking {
  const row = results.at(-1)?.results[0];
  if (!row) {
    throw new ViolationError(VIOLATIONS.bookingNotFound);
  }
  return toBooking(row);
}

function toBooking(row: BookingRow): Booking {
  return { ...row, nightPrices: JSON.parse(row.nightPrices) };
}

function bookingValues(request: BookingRequest): (string | number)[] {
  return [
    request.houseId,
    request.checkIn,
    request.checkOut,
    request.guestName,
    request.guestPhone,
    request.prepayment,
  ];
}

function readBooking(fields: RequestFields): BookingRequest {
  const guestPhone = readText(fields.guestPhone, 0, MAX_GUEST_PHONE_LENGTH);

  return {
    ...readStay(fields),
    houseId: readWholeNumber(fields.houseId, 1, Number.MAX_SAFE_INTEGER),
    guestName: readText(fields.guestName, 1, MAX_GUEST_NAME_LENGTH),
    guestPhone: requireValid(guestPhone, GUEST_PHONE.test(guestPhone)),
    prepayment: readWholeNumber(fields.prepayment, 0, MAX_PREPAYMENT),
  };
}

function readStay(fields: RequestFields): Stay {
  const stay = { checkIn: readDate(fields.checkIn), checkOut: readDate(fields.checkOut) };

  if (stay.checkOut <= stay.checkIn) {
    throw new ViolationError(VIOLATIONS.checkOutNotAfterCheckIn);
  }
  if (countNights(stay) > MAX_NIGHTS) {
    throw new ViolationError(VIOLATIONS.stayTooLong);
  }
  return stay;
}
