import type { Booking } from "./resortApi";

export type PaymentState = "paid" | "partly-paid" | "unpaid" | "price-not-set";

const PRICE_NOT_SET = 0;

type PaymentTerms = Pick<Booking, "nightPrices" | "prepayment">;

export function isPriceSet(nightPrices: number[]): boolean {
  return !nightPrices.includes(PRICE_NOT_SET);
}

/** Stays 0 until every night has a price, so that a part of the sum is never taken for the whole. */
export function totalPriceOf(nightPrices: number[]): number {
  return isPriceSet(nightPrices) ? nightPrices.reduce((sum, price) => sum + price, 0) : 0;
}

/** Negative when the guest has paid more than the stay costs. */
export function remainingPaymentOf(terms: PaymentTerms): number {
  return totalPriceOf(terms.nightPrices) - terms.prepayment;
}

export function paymentStateOf(terms: PaymentTerms): PaymentState {
  if (!isPriceSet(terms.nightPrices)) return "price-not-set";
  if (remainingPaymentOf(terms) <= 0) return "paid";
  return terms.prepayment > 0 ? "partly-paid" : "unpaid";
}
