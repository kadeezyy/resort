import type { Booking, House, PricePeriod } from "./resortApi";
import { daysBetween, nightsOf, type Stay } from "./stay";

export function findPricePeriod(house: House, night: string, pricePeriods: PricePeriod[]): PricePeriod | undefined {
  return pricePeriods.find(
    ({ houseId, firstDay, lastDay }) => houseId === house.id && firstDay <= night && night <= lastDay,
  );
}

/** The price that a new booking of this night gets. */
export function priceOfNight(house: House, night: string, pricePeriods: PricePeriod[]): number {
  return findPricePeriod(house, night, pricePeriods)?.pricePerNight ?? house.pricePerNight;
}

/** The server prices a stay the same way: nights of the opened booking keep their prices, added ones take the current. */
export function nightPricesOf(
  stay: Stay,
  house: House,
  pricePeriods: PricePeriod[],
  openedBooking?: Booking,
): number[] {
  return nightsOf(stay).map((night) => {
    const bookedPrice = openedBooking?.nightPrices[daysBetween(openedBooking.checkIn, night)];
    return bookedPrice || priceOfNight(house, night, pricePeriods);
  });
}
