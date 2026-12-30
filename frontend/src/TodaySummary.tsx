import type { Booking, House } from "./resortApi";
import { bookingsByHouseId, findFreeHouses, nightOf, today } from "./stay";
import { TEXTS } from "./texts";

interface TodaySummaryProps {
  houses: House[];
  bookings: Booking[];
  onOpenBooking: (booking: Booking) => void;
}

export function TodaySummary({ houses, bookings, onOpenBooking }: TodaySummaryProps) {
  const currentDate = today();
  const bookingsTonight = bookingsByHouseId(nightOf(currentDate), bookings);
  const freeHouses = findFreeHouses(houses, bookingsTonight);

  function renderGuests(title: string, guestBookings: Booking[]) {
    return (
      <section>
        <h2>{title}</h2>
        {guestBookings.length === 0 && <p className="hint">{TEXTS.nobody}</p>}
        {guestBookings.map((booking) => (
          <button key={booking.id} type="button" onClick={() => onOpenBooking(booking)}>
            <strong>{houses.find((house) => house.id === booking.houseId)?.name}</strong>
            <span>{booking.guestName}</span>
            <span className="hint">{TEXTS.shortPayment(booking)}</span>
          </button>
        ))}
      </section>
    );
  }

  return (
    <div className="today-summary">
      {renderGuests(
        TEXTS.arrivingToday,
        bookings.filter((booking) => booking.checkIn === currentDate),
      )}
      {renderGuests(
        TEXTS.leavingToday,
        bookings.filter((booking) => booking.checkOut === currentDate),
      )}
      <section>
        <h2>{TEXTS.freeToday}</h2>
        <p>{freeHouses.map((house) => house.name).join(", ") || TEXTS.noFreeHouses}</p>
      </section>
    </div>
  );
}
