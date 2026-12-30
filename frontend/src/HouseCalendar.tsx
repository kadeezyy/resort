import { dayOfMonth } from "./calendarMonth";
import { MonthCalendar } from "./MonthCalendar";
import type { Booking } from "./resortApi";
import { findBookingDuring, nightOf, type Stay, today } from "./stay";
import { TEXTS } from "./texts";

interface HouseCalendarProps {
  bookings: Booking[];
  stay: Stay;
  onChooseDay: (day: string) => void;
  onOpenBooking: (booking: Booking) => void;
}

export function HouseCalendar({ bookings, stay, onChooseDay, onOpenBooking }: HouseCalendarProps) {
  function renderDay(day: string) {
    const booking = findBookingDuring(nightOf(day), bookings);
    const leavingBooking = bookings.find(({ checkOut }) => checkOut === day);
    const description = describeDay(day, booking, leavingBooking);

    return (
      <button
        type="button"
        className={dayClassName(booking, leavingBooking)}
        aria-label={description}
        title={description}
        aria-pressed={stay.checkIn <= day && day <= stay.checkOut}
        aria-current={day === today() ? "date" : undefined}
        onClick={() => (booking ? onOpenBooking(booking) : onChooseDay(day))}
      >
        {dayOfMonth(day)}
      </button>
    );
  }

  return (
    <section className="calendar">
      <MonthCalendar shownDay={stay.checkIn} renderDay={renderDay} />

      <div className="legend">
        <span className="free">{TEXTS.free}</span>
        <span className="occupied">{TEXTS.occupied}</span>
        <span className="leaving">{TEXTS.leaving}</span>
        <span className="chosen">{TEXTS.chosen}</span>
      </div>
      <p className="hint">{TEXTS.calendarHint}</p>
    </section>
  );
}

function describeDay(day: string, booking?: Booking, leavingBooking?: Booking): string {
  if (booking) return TEXTS.occupiedDay(day, booking);
  return leavingBooking ? TEXTS.leavingDay(day, leavingBooking) : TEXTS.freeDay(day);
}

function dayClassName(booking?: Booking, leavingBooking?: Booking): string {
  if (booking) return "day occupied";
  return leavingBooking ? "day leaving" : "day free";
}
