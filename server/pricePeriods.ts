import type { PricePeriod, PricePeriodRequest } from "../frontend/src/resortApi";
import { PRICE_UNPRICED_NIGHTS } from "./bookedNights";
import { findHouse, MAX_PRICE } from "./houses";
import { readDate, readWholeNumber, type RequestFields } from "./requestFields";
import { VIOLATIONS, ViolationError } from "./violations";

const PERIOD_COLUMNS = `
  id, house_id AS houseId, first_day AS firstDay, last_day AS lastDay, price_per_night AS pricePerNight`;

const SELECT_PERIODS = `SELECT ${PERIOD_COLUMNS} FROM price_periods ORDER BY first_day`;
const SELECT_PERIOD_ID = "SELECT id FROM price_periods WHERE id = ?";
const DELETE_PERIOD = "DELETE FROM price_periods WHERE id = ? RETURNING id";

// Both write nothing when the dates cross another period of the house.
const INSERT_PERIOD = `
  INSERT INTO price_periods (house_id, first_day, last_day, price_per_night)
  SELECT ?1, ?2, ?3, ?4
  WHERE NOT EXISTS (
    SELECT 1 FROM price_periods WHERE house_id = ?1 AND first_day <= ?3 AND last_day >= ?2)
  RETURNING ${PERIOD_COLUMNS}`;
const UPDATE_PERIOD = `
  UPDATE price_periods
  SET house_id = ?1, first_day = ?2, last_day = ?3, price_per_night = ?4
  WHERE id = ?5
    AND NOT EXISTS (
      SELECT 1 FROM price_periods AS other
      WHERE other.id <> ?5 AND other.house_id = ?1 AND other.first_day <= ?3 AND other.last_day >= ?2)
  RETURNING ${PERIOD_COLUMNS}`;

export async function listPricePeriods(database: D1Database): Promise<PricePeriod[]> {
  return (await database.prepare(SELECT_PERIODS).all<PricePeriod>()).results;
}

export async function addPricePeriod(database: D1Database, fields: RequestFields): Promise<PricePeriod> {
  const period = await readPeriod(database, fields);
  return savePeriod(database, database.prepare(INSERT_PERIOD).bind(...periodValues(period)));
}

export async function changePricePeriod(
  database: D1Database,
  periodId: number,
  fields: RequestFields,
): Promise<PricePeriod> {
  requirePeriod(await database.prepare(SELECT_PERIOD_ID).bind(periodId).first());

  const period = await readPeriod(database, fields);
  return savePeriod(database, database.prepare(UPDATE_PERIOD).bind(...periodValues(period), periodId));
}

export async function deletePricePeriod(database: D1Database, periodId: number): Promise<void> {
  requirePeriod(await database.prepare(DELETE_PERIOD).bind(periodId).first());
}

async function savePeriod(database: D1Database, statement: D1PreparedStatement): Promise<PricePeriod> {
  const [saved] = await database.batch<PricePeriod>([statement, database.prepare(PRICE_UNPRICED_NIGHTS)]);

  if (!saved.results[0]) {
    throw new ViolationError(VIOLATIONS.pricePeriodsOverlap);
  }
  return saved.results[0];
}

async function readPeriod(database: D1Database, fields: RequestFields): Promise<PricePeriodRequest> {
  const period = {
    houseId: readWholeNumber(fields.houseId, 1, Number.MAX_SAFE_INTEGER),
    firstDay: readDate(fields.firstDay),
    lastDay: readDate(fields.lastDay),
    pricePerNight: readWholeNumber(fields.pricePerNight, 1, MAX_PRICE),
  };
  await findHouse(database, period.houseId);

  if (period.lastDay < period.firstDay) {
    throw new ViolationError(VIOLATIONS.lastDayBeforeFirst);
  }
  return period;
}

function periodValues({ houseId, firstDay, lastDay, pricePerNight }: PricePeriodRequest): (string | number)[] {
  return [houseId, firstDay, lastDay, pricePerNight];
}

function requirePeriod(period: object | null): void {
  if (!period) {
    throw new ViolationError(VIOLATIONS.pricePeriodNotFound);
  }
}
