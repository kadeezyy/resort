import type { House, HouseTerms } from "../frontend/src/resortApi";
import { PRICE_UNPRICED_NIGHTS } from "./bookedNights";
import { readText, readWholeNumber, type RequestFields } from "./requestFields";
import { VIOLATIONS, ViolationError } from "./violations";

export const MAX_PRICE = 1_000_000_000;

const MAX_CAPACITY = 50;
const MAX_BLOCK_REASON_LENGTH = 500;
const MAX_NOTE_LENGTH = 200;

const HOUSE_COLUMNS = `
  id, name, rooms, capacity, price_per_night AS pricePerNight, block_reason AS blockReason, note`;

const SELECT_HOUSES = `SELECT ${HOUSE_COLUMNS} FROM houses ORDER BY id`;
const SELECT_HOUSE = `SELECT ${HOUSE_COLUMNS} FROM houses WHERE id = ?`;
const UPDATE_TERMS = `UPDATE houses SET capacity = ?, price_per_night = ? WHERE id = ? RETURNING ${HOUSE_COLUMNS}`;
const UPDATE_BLOCK_REASON = `UPDATE houses SET block_reason = ? WHERE id = ? RETURNING ${HOUSE_COLUMNS}`;
const UPDATE_NOTE = `UPDATE houses SET note = ? WHERE id = ? RETURNING ${HOUSE_COLUMNS}`;

export async function listHouses(database: D1Database): Promise<House[]> {
  return (await database.prepare(SELECT_HOUSES).all<House>()).results;
}

export async function findHouse(database: D1Database, houseId: number): Promise<House> {
  return requireHouse(await database.prepare(SELECT_HOUSE).bind(houseId).first<House>());
}

export async function checkNotBlocked(database: D1Database, houseId: number): Promise<void> {
  if ((await findHouse(database, houseId)).blockReason) {
    throw new ViolationError(VIOLATIONS.houseBlocked);
  }
}

export async function changeHouseTerms(database: D1Database, houseId: number, fields: RequestFields): Promise<House> {
  const { capacity, pricePerNight } = readTerms(fields);

  const [updated] = await database.batch<House>([
    database.prepare(UPDATE_TERMS).bind(capacity, pricePerNight, houseId),
    database.prepare(PRICE_UNPRICED_NIGHTS),
  ]);
  return requireHouse(updated.results[0]);
}

export async function blockHouse(database: D1Database, houseId: number, fields: RequestFields): Promise<House> {
  const reason = readText(fields.reason, 1, MAX_BLOCK_REASON_LENGTH);
  return requireHouse(await database.prepare(UPDATE_BLOCK_REASON).bind(reason, houseId).first<House>());
}

export async function unblockHouse(database: D1Database, houseId: number): Promise<void> {
  requireHouse(await database.prepare(UPDATE_BLOCK_REASON).bind(null, houseId).first<House>());
}

export async function changeNote(database: D1Database, houseId: number, fields: RequestFields): Promise<House> {
  const note = readText(fields.note, 0, MAX_NOTE_LENGTH);
  return requireHouse(await database.prepare(UPDATE_NOTE).bind(note || null, houseId).first<House>());
}

function readTerms(fields: RequestFields): HouseTerms {
  return {
    capacity: readWholeNumber(fields.capacity, 1, MAX_CAPACITY),
    pricePerNight: readWholeNumber(fields.pricePerNight, 0, MAX_PRICE),
  };
}

function requireHouse(house: House | null | undefined): House {
  if (!house) {
    throw new ViolationError(VIOLATIONS.houseNotFound);
  }
  return house;
}
