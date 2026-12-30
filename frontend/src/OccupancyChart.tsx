import { type CSSProperties, useState } from "react";
import { dayOfMonth, weekdayNumber } from "./calendarMonth";
import { paymentStateOf, remainingPaymentOf } from "./payment";
import type { Booking, House } from "./resortApi";
import { HOUSE_GROUPS } from "./resortPlanLayout";
import { addDays, areCrossing, daysBetween, findBookingDuring, nightOf, type Stay, today } from "./stay";
import { TEXTS } from "./texts";
import { useBookingDrag } from "./useBookingDrag";

const VISIBLE_DAYS_COUNT = 18;
const PAST_DAYS_COUNT = 2;
const DAYS_IN_WEEK = 7;
const SATURDAY_NUMBER = 6;
const HALF_OF_DAY = 0.5;

interface OccupancyChartProps {
  houses: House[];
  bookings: Booking[];
  openedBooking?: Booking;
  newBookingHouseId?: number;
  newBookingStay: Stay;
  onChooseDay: (houseId: number, day: string) => void;
  onOpenBooking: (booking: Booking) => void;
  onMoveBooking: (booking: Booking, houseId: number) => void;
}

/** Houses by rows and days by columns, the usual chart of a hotel front desk. */
export function OccupancyChart({
  houses,
  bookings,
  openedBooking,
  newBookingHouseId,
  newBookingStay,
  onChooseDay,
  onOpenBooking,
  onMoveBooking,
}: OccupancyChartProps) {
  const [firstDay, setFirstDay] = useState(addDays(today(), -PAST_DAYS_COUNT));
  const { targetHouseId, dragSourceProps, dropTargetProps } = useBookingDrag(onMoveBooking);

  const days = Array.from({ length: VISIBLE_DAYS_COUNT }, (_, index) => addDays(firstDay, index));
  const visibleStay = { checkIn: firstDay, checkOut: addDays(firstDay, VISIBLE_DAYS_COUNT) };

  function renderHouse(house: House) {
    const houseBookings = bookings.filter((booking) => booking.houseId === house.id);
    const visibleBookings = houseBookings.filter((booking) => areCrossing(booking, visibleStay));

    return (
      <div
        key={house.id}
        className={house.blockReason ? "chart-row blocked" : "chart-row"}
        data-drop-target={house.id === targetHouseId}
        {...dropTargetProps(house.id)}
      >
        <div className="chart-house" title={house.blockReason ?? undefined}>
          <strong>{house.name}</strong>
          <span>{TEXTS.seats(house.capacity)}</span>
        </div>
        <div className="chart-days">
          {days.map((day) => (
            <button
              key={day}
              type="button"
              tabIndex={-1}
              className={dayClassName(day)}
              data-leaving={isLeft(day, houseBookings)}
              aria-label={TEXTS.houseDay(house, day)}
              title={TEXTS.houseDay(house, day)}
              onClick={() => onChooseDay(house.id, day)}
            />
          ))}
          {visibleBookings.map(renderBooking)}
          {house.id === newBookingHouseId && areCrossing(newBookingStay, visibleStay) && (
            <div className="bar new-booking" style={positionOnChart(newBookingStay, firstDay)}>
              {TEXTS.newBooking}
            </div>
          )}
        </div>
      </div>
    );
  }

  function renderBooking(booking: Booking) {
    const remainingPayment = remainingPaymentOf(booking);

    return (
      <button
        key={booking.id}
        type="button"
        className={`bar ${paymentStateOf(booking)}`}
        style={positionOnChart(booking, firstDay)}
        title={TEXTS.bookingSummary(booking)}
        aria-pressed={booking.id === openedBooking?.id}
        onClick={() => onOpenBooking(booking)}
        {...dragSourceProps(booking)}
      >
        <strong>{TEXTS.surname(booking)}</strong>
        {remainingPayment > 0 && <span>{TEXTS.amount(remainingPayment)}</span>}
      </button>
    );
  }

  return (
    <section>
      <div className="chart-title">
        <h1>{TEXTS.period(firstDay, days[days.length - 1])}</h1>
        <div className="actions">
          <button
            type="button"
            aria-label={TEXTS.previousWeek}
            onClick={() => setFirstDay(addDays(firstDay, -DAYS_IN_WEEK))}
          >
            ‹
          </button>
          <button type="button" onClick={() => setFirstDay(addDays(today(), -PAST_DAYS_COUNT))}>
            {TEXTS.today}
          </button>
          <button
            type="button"
            aria-label={TEXTS.nextWeek}
            onClick={() => setFirstDay(addDays(firstDay, DAYS_IN_WEEK))}
          >
            ›
          </button>
        </div>
      </div>

      <div className="chart-scroll">
        <div className="chart">
          <div className="chart-row chart-head">
            <div className="chart-house" />
            <div className="chart-days">
              {days.map((day) => (
                <div key={day} className={dayClassName(day)}>
                  <strong>{dayOfMonth(day)}</strong>
                  <span>{TEXTS.weekdays[weekdayNumber(day) - 1]}</span>
                </div>
              ))}
            </div>
          </div>
          {HOUSE_GROUPS.map(({ title, houseIds }) => (
            <div key={title}>
              <div className="chart-group">
                <span>{title}</span>
              </div>
              {houses.filter((house) => houseIds.includes(house.id)).map(renderHouse)}
            </div>
          ))}
        </div>
      </div>

      <div className="legend">
        <span className="paid">{TEXTS.paid}</span>
        <span className="partly-paid">{TEXTS.partlyPaid}</span>
        <span className="unpaid">{TEXTS.unpaid}</span>
        <span className="price-not-set">{TEXTS.priceNotSet}</span>
        <span className="blocked">{TEXTS.blocked}</span>
        <span className="leaving">{TEXTS.leaving}</span>
      </div>
      <p className="hint">{TEXTS.chartHint}</p>
    </section>
  );
}

function dayClassName(day: string): string {
  if (day === today()) return "chart-day current";
  return weekdayNumber(day) >= SATURDAY_NUMBER ? "chart-day weekend" : "chart-day";
}

/** A guest leaves on the day and nobody takes the house that night. */
function isLeft(day: string, houseBookings: Booking[]): boolean {
  return houseBookings.some(({ checkOut }) => checkOut === day) && !findBookingDuring(nightOf(day), houseBookings);
}

/** A stay starts and ends in the middle of a day, so the next guest's bar fits on the day the previous one leaves. */
function positionOnChart(stay: Stay, firstDay: string): CSSProperties {
  const start = Math.max(daysBetween(firstDay, stay.checkIn) + HALF_OF_DAY, 0);
  const end = Math.min(daysBetween(firstDay, stay.checkOut) + HALF_OF_DAY, VISIBLE_DAYS_COUNT);

  return {
    left: `${(start / VISIBLE_DAYS_COUNT) * 100}%`,
    width: `${((end - start) / VISIBLE_DAYS_COUNT) * 100}%`,
  };
}
