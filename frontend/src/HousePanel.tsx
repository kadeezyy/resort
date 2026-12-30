import type { ReactNode } from "react";
import { BookingList } from "./BookingList";
import { HouseCalendar } from "./HouseCalendar";
import { priceOfNight } from "./nightPrices";
import type { Booking, House, PricePeriod } from "./resortApi";
import type { Stay } from "./stay";
import { TEXTS } from "./texts";

interface HousePanelProps {
  house: House;
  bookings: Booking[];
  stay: Stay;
  pricePeriods: PricePeriod[];
  bookingForm: ReactNode;
  onChooseDay: (day: string) => void;
  onOpenBooking: (booking: Booking) => void;
}

/** Everything about one house: its calendar, the booking being edited and all its bookings. */
export function HousePanel({
  house,
  bookings,
  stay,
  pricePeriods,
  bookingForm,
  onChooseDay,
  onOpenBooking,
}: HousePanelProps) {
  return (
    <>
      <div>
        <h1>{house.name}</h1>
        <p className="hint">{TEXTS.houseSummary(house)}</p>
        <p>{TEXTS.priceOfDay(stay.checkIn, priceOfNight(house, stay.checkIn, pricePeriods))}</p>
        {house.note && <p>{TEXTS.noteOf(house.note)}</p>}
      </div>

      <div className="calendar-and-booking">
        <HouseCalendar bookings={bookings} stay={stay} onChooseDay={onChooseDay} onOpenBooking={onOpenBooking} />
        {bookingForm}
      </div>

      <section>
        <h2>{TEXTS.houseBookings}</h2>
        <BookingList bookings={bookings} onOpen={onOpenBooking} />
      </section>
    </>
  );
}
