import { nextDay, toIsoDate } from "./stay";

const SUNDAY_NUMBER = 7;

/** A month is represented by the ISO date of its first day. */
export function monthOf(isoDate: string): string {
  return `${isoDate.slice(0, 7)}-01`;
}

export function shiftMonth(month: string, monthsCount: number): string {
  const firstDay = new Date(month);
  return toIsoDate(firstDay.setUTCMonth(firstDay.getUTCMonth() + monthsCount));
}

export function daysOf(month: string): string[] {
  const days: string[] = [];
  for (let day = month; monthOf(day) === month; day = nextDay(day)) {
    days.push(day);
  }
  return days;
}

export function dayOfMonth(isoDate: string): number {
  return new Date(isoDate).getUTCDate();
}

/** Monday is 1, Sunday is 7. */
export function weekdayNumber(isoDate: string): number {
  return new Date(isoDate).getUTCDay() || SUNDAY_NUMBER;
}

export function formatMonth(month: string): string {
  return new Date(month).toLocaleDateString("ru-RU", { month: "long", year: "numeric", timeZone: "UTC" });
}
