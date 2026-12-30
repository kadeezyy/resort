import { VIOLATIONS, ViolationError } from "./violations";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const JSON_CONTENT = "application/json";

/** The body of a request as it came, nothing in it is checked yet. */
export type RequestFields = Record<string, unknown>;

export async function readFields(request: Request): Promise<RequestFields> {
  // Browsers let other sites send plain text with the saved password, but not JSON.
  const isJson = request.headers.get("Content-Type")?.startsWith(JSON_CONTENT);
  const fields = isJson ? await request.json().catch(() => null) : null;
  return requireValid(fields, typeof fields === "object" && fields !== null) as RequestFields;
}

export function readText(value: unknown, minLength: number, maxLength: number): string {
  const text = typeof value === "string" ? value.trim() : "";
  return requireValid(text, typeof value === "string" && text.length >= minLength && text.length <= maxLength);
}

export function readWholeNumber(value: unknown, min: number, max: number): number {
  return requireValid(value, Number.isInteger(value) && Number(value) >= min && Number(value) <= max) as number;
}

export function readDate(value: unknown): string {
  return requireValid(value, typeof value === "string" && ISO_DATE.test(value) && isCalendarDate(value)) as string;
}

export function requireValid<Value>(value: Value, isValid: boolean): Value {
  if (!isValid) {
    throw new ViolationError(VIOLATIONS.invalidFields);
  }
  return value;
}

/** February 30 is read as a day of March, so the date must come back the same. */
function isCalendarDate(isoDate: string): boolean {
  const date = new Date(isoDate);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(isoDate);
}
