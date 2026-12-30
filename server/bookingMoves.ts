import type { Booking } from "../frontend/src/resortApi";
import { occupyNights, PRICE_UNPRICED_NIGHTS } from "./bookedNights";
import {
  type BookingRow,
  findBooking,
  readChangedBooking,
  SELECT_BOOKING,
  UPDATE_HOUSE_OF_NIGHTS,
} from "./bookings";
import { checkNotBlocked } from "./houses";
import { readWholeNumber, type RequestFields } from "./requestFields";
import { VIOLATIONS } from "./violations";

const SELECT_DISPLACED_BOOKING_IDS = `
  SELECT id FROM bookings WHERE id <> ? AND house_id = ? AND check_in < ? AND check_out > ?`;
const UPDATE_HOUSE_OF_BOOKING = "UPDATE bookings SET house_id = ? WHERE id = ?";

/** Moves a booking to another house. Bookings that take its dates there go to its former house. */
export async function moveBooking(database: D1Database, bookingId: number, fields: RequestFields): Promise<Booking> {
  const houseId = readWholeNumber(fields.houseId, 1, Number.MAX_SAFE_INTEGER);
  const booking = await findBooking(database, bookingId);
  const displacedBookingIds = await findDisplacedBookingIds(database, booking, houseId);

  await checkNotBlocked(database, houseId);
  if (displacedBookingIds.length > 0) {
    await checkNotBlocked(database, booking.houseId);
  }

  const results = await occupyNights<BookingRow>(
    database,
    [
      // Without a house the nights take no place, so the displaced bookings can come in.
      database.prepare(UPDATE_HOUSE_OF_NIGHTS).bind(null, bookingId),
      ...displacedBookingIds.flatMap((displacedId) => changeHouse(database, displacedId, booking.houseId)),
      ...changeHouse(database, bookingId, houseId),
      database.prepare(PRICE_UNPRICED_NIGHTS),
      database.prepare(SELECT_BOOKING).bind(bookingId),
    ],
    displacedBookingIds.length > 0 ? VIOLATIONS.swapImpossible : VIOLATIONS.datesOccupied,
  );
  return readChangedBooking(results);
}

async function findDisplacedBookingIds(database: D1Database, booking: Booking, houseId: number): Promise<number[]> {
  const { results } = await database
    .prepare(SELECT_DISPLACED_BOOKING_IDS)
    .bind(booking.id, houseId, booking.checkOut, booking.checkIn)
    .all<{ id: number }>();
  return results.map(({ id }) => id);
}

function changeHouse(database: D1Database, bookingId: number, houseId: number): D1PreparedStatement[] {
  return [
    database.prepare(UPDATE_HOUSE_OF_BOOKING).bind(houseId, bookingId),
    database.prepare(UPDATE_HOUSE_OF_NIGHTS).bind(houseId, bookingId),
  ];
}
