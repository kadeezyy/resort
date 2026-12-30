import { useState } from "react";
import type { Booking, House, PricePeriod } from "./resortApi";
import { ResortPlan } from "./ResortPlan";
import { addDays, bookingsByHouseId, findFreeHouses, leavingBookingsByHouseId, nextDay, nightOf } from "./stay";
import { TEXTS } from "./texts";

interface DayPlanProps {
  houses: House[];
  bookings: Booking[];
  pricePeriods: PricePeriod[];
  initialDay: string;
  onChooseDay: (houseId: number, day: string) => void;
  onOpenBooking: (booking: Booking) => void;
  onOpenIssues: (houseId: number) => void;
  onMoveBooking: (booking: Booking, houseId: number) => void;
}

/** The plan of a single day that can be turned day by day. */
export function DayPlan({
  houses,
  bookings,
  pricePeriods,
  initialDay,
  onChooseDay,
  onOpenBooking,
  onOpenIssues,
  onMoveBooking,
}: DayPlanProps) {
  const [day, setDay] = useState(initialDay);

  const bookingsOfDay = bookingsByHouseId(nightOf(day), bookings);

  return (
    <div className="day-plan">
      <div className="month">
        <button type="button" aria-label={TEXTS.previousDay} onClick={() => setDay(addDays(day, -1))}>
          ‹
        </button>
        <strong>{TEXTS.dayTitle(day)}</strong>
        <button type="button" aria-label={TEXTS.nextDay} onClick={() => setDay(nextDay(day))}>
          ›
        </button>
      </div>
      <p className="hint">{TEXTS.freeHousesOfDay(findFreeHouses(houses, bookingsOfDay).length, houses.length)}</p>
      <ResortPlan
        houses={houses}
        night={day}
        pricePeriods={pricePeriods}
        bookingsByHouseId={bookingsOfDay}
        leavingBookingsByHouseId={leavingBookingsByHouseId(day, bookings)}
        onChooseHouse={(houseId) => onChooseDay(houseId, day)}
        onOpenBooking={onOpenBooking}
        onOpenIssues={onOpenIssues}
        onMoveBooking={onMoveBooking}
      />
    </div>
  );
}
