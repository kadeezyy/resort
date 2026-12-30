import { type Violation, ViolationError } from "./violations";

const NIGHT_TAKEN_MESSAGE = "UNIQUE constraint failed: booked_nights.house_id, booked_nights.night";

/** A night booked before it had a price takes the first price set. Priced nights never change. */
export const PRICE_UNPRICED_NIGHTS = `
  UPDATE booked_nights
  SET price = coalesce(
    (SELECT price_per_night
     FROM price_periods
     WHERE price_periods.house_id = booked_nights.house_id
       AND booked_nights.night BETWEEN first_day AND last_day),
    (SELECT price_per_night FROM houses WHERE houses.id = booked_nights.house_id))
  WHERE price = 0`;

/** Runs all the statements or none of them. The database itself refuses to book a taken night. */
export async function occupyNights<Row>(
  database: D1Database,
  statements: D1PreparedStatement[],
  violationWhenTaken: Violation,
): Promise<D1Result<Row>[]> {
  try {
    return await database.batch<Row>(statements);
  } catch (error) {
    if (error instanceof Error && error.message.includes(NIGHT_TAKEN_MESSAGE)) {
      throw new ViolationError(violationWhenTaken);
    }
    throw error;
  }
}
