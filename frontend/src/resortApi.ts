import type { Stay } from "./stay";
import { TEXTS } from "./texts";

const HOUSES_URL = "/api/houses";
const BOOKINGS_URL = "/api/bookings";
const PRICE_PERIODS_URL = "/api/price-periods";

export interface HouseTerms {
  capacity: number;
  pricePerNight: number;
}

export interface House extends HouseTerms {
  id: number;
  name: string;
  rooms: number;
  /** A house with a reason is blocked and takes no new bookings. */
  blockReason: string | null;
  /** Minor things that do not prevent new bookings. */
  note: string | null;
}

export interface BookingRequest extends Stay {
  houseId: number;
  guestName: string;
  guestPhone: string;
  prepayment: number;
}

export interface Booking extends BookingRequest {
  id: number;
  /** One price for every night in turn, starting with the check-in night. */
  nightPrices: number[];
}

/** A special price of one house for the nights from the first to the last day inclusive. */
export interface PricePeriodRequest {
  houseId: number;
  firstDay: string;
  lastDay: string;
  pricePerNight: number;
}

export interface PricePeriod extends PricePeriodRequest {
  id: number;
}

export async function loadHouses(): Promise<House[]> {
  return (await send("GET", HOUSES_URL)).json();
}

export async function loadBookings(): Promise<Booking[]> {
  return (await send("GET", BOOKINGS_URL)).json();
}

export async function changeHouseTerms(houseId: number, terms: HouseTerms): Promise<void> {
  await send("PUT", `${HOUSES_URL}/${houseId}`, terms);
}

export async function blockHouse(houseId: number, reason: string): Promise<void> {
  await send("PUT", `${HOUSES_URL}/${houseId}/block`, { reason });
}

export async function unblockHouse(houseId: number): Promise<void> {
  await send("DELETE", `${HOUSES_URL}/${houseId}/block`);
}

export async function changeHouseNote(houseId: number, note: string): Promise<void> {
  await send("PUT", `${HOUSES_URL}/${houseId}/note`, { note });
}

export async function createBooking(request: BookingRequest): Promise<Booking> {
  return (await send("POST", BOOKINGS_URL, request)).json();
}

export async function changeBooking(bookingId: number, request: BookingRequest): Promise<void> {
  await send("PUT", `${BOOKINGS_URL}/${bookingId}`, request);
}

/** Bookings that take the same dates in the other house go to the former house of this one. */
export async function moveBooking(bookingId: number, houseId: number): Promise<void> {
  await send("PUT", `${BOOKINGS_URL}/${bookingId}/house`, { houseId });
}

export async function cancelBooking(bookingId: number): Promise<void> {
  await send("DELETE", `${BOOKINGS_URL}/${bookingId}`);
}

export async function loadPricePeriods(): Promise<PricePeriod[]> {
  return (await send("GET", PRICE_PERIODS_URL)).json();
}

export async function addPricePeriod(request: PricePeriodRequest): Promise<void> {
  await send("POST", PRICE_PERIODS_URL, request);
}

export async function changePricePeriod(periodId: number, request: PricePeriodRequest): Promise<void> {
  await send("PUT", `${PRICE_PERIODS_URL}/${periodId}`, request);
}

export async function deletePricePeriod(periodId: number): Promise<void> {
  await send("DELETE", `${PRICE_PERIODS_URL}/${periodId}`);
}

async function send(method: string, url: string, body?: object): Promise<Response> {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  }).catch(() => {
    throw new Error(TEXTS.serverUnavailable);
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
  return response;
}

async function readErrorMessage(response: Response): Promise<string> {
  const error = (await response.json().catch(() => undefined)) as { detail?: unknown } | undefined;
  // Field validation errors come as a technical list, business errors as a ready message.
  return typeof error?.detail === "string" ? error.detail : TEXTS.requestFailed;
}
