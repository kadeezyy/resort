import type { Booking, House } from "./resortApi";

const MILLISECONDS_IN_DAY = 24 * 60 * 60 * 1000;

/** The server accepts no longer stays. The limit also catches a mistyped year. */
export const MAX_NIGHTS = 365;

/** Dates are ISO strings (YYYY-MM-DD), so they compare correctly as plain text. */
export interface Stay {
  checkIn: string;
  checkOut: string;
}

export function today(): string {
  const now = new Date();
  return toIsoDate(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function addDays(isoDate: string, daysCount: number): string {
  return toIsoDate(Date.parse(isoDate) + daysCount * MILLISECONDS_IN_DAY);
}

export function nextDay(isoDate: string): string {
  return addDays(isoDate, 1);
}

export function daysBetween(firstDate: string, secondDate: string): number {
  return (Date.parse(secondDate) - Date.parse(firstDate)) / MILLISECONDS_IN_DAY;
}

/** The night that starts on the given day. */
export function nightOf(isoDate: string): Stay {
  return { checkIn: isoDate, checkOut: nextDay(isoDate) };
}

export function countNights(stay: Stay): number {
  return Math.max(daysBetween(stay.checkIn, stay.checkOut), 0);
}

export function nightsOf(stay: Stay): string[] {
  return Array.from({ length: countNights(stay) }, (_, index) => addDays(stay.checkIn, index));
}

export function areCrossing(first: Stay, second: Stay): boolean {
  return first.checkIn < second.checkOut && second.checkIn < first.checkOut;
}

/** The booking that takes each occupied house during the stay. */
export function bookingsByHouseId(stay: Stay, bookings: Booking[]): Map<number, Booking> {
  return new Map(
    bookings.filter((booking) => areCrossing(booking, stay)).map((booking) => [booking.houseId, booking]),
  );
}

/** The booking whose guest leaves each house on the day. The house can be taken again that night. */
export function leavingBookingsByHouseId(day: string, bookings: Booking[]): Map<number, Booking> {
  return new Map(bookings.filter(({ checkOut }) => checkOut === day).map((booking) => [booking.houseId, booking]));
}

export function findFreeHouses(houses: House[], bookingsByHouseId: Map<number, Booking>): House[] {
  return houses.filter((house) => !house.blockReason && !bookingsByHouseId.has(house.id));
}

export function findBookingDuring(stay: Stay, houseBookings: Booking[]): Booking | undefined {
  return houseBookings.find((booking) => areCrossing(booking, stay));
}

export function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString("ru-RU", { timeZone: "UTC" });
}

export function formatDayAndMonth(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" });
}

export function formatShortDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", timeZone: "UTC" });
}

export function toIsoDate(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}
