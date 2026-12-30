import { isPriceSet, remainingPaymentOf, totalPriceOf } from "./payment";
import type { Booking } from "./resortApi";
import { countNights, today } from "./stay";
import { formatStay, TEXTS } from "./texts";

interface BookingListProps {
  bookings: Booking[];
  onOpen: (booking: Booking) => void;
}

export function BookingList({ bookings, onOpen }: BookingListProps) {
  const currentDate = today();
  const activeBookings = bookings.filter((booking) => booking.checkOut >= currentDate);
  const pastBookings = bookings.filter((booking) => booking.checkOut < currentDate);

  function renderBooking(booking: Booking) {
    return (
      <li key={booking.id}>
        <button type="button" className="booking" onClick={() => onOpen(booking)}>
          <span>
            <strong>{formatStay(booking)}</strong>
            <small>{TEXTS.nights(countNights(booking))}</small>
          </span>
          <span>
            {booking.guestName}
            <small>{booking.guestPhone}</small>
          </span>
          {isPriceSet(booking.nightPrices) ? (
            <span>
              <strong>{TEXTS.remainingPayment(remainingPaymentOf(booking))}</strong>
              <small>{TEXTS.prepaymentOf(booking.prepayment, totalPriceOf(booking.nightPrices))}</small>
            </span>
          ) : (
            <span>
              {TEXTS.prepaymentWithoutPrice(booking.prepayment)}
              <small>{TEXTS.priceNotSet}</small>
            </span>
          )}
        </button>
      </li>
    );
  }

  return (
    <section className="booking-list">
      {activeBookings.length === 0 && <p className="hint">{TEXTS.noBookings}</p>}
      <ul>{activeBookings.map(renderBooking)}</ul>

      {pastBookings.length > 0 && (
        <details>
          <summary>{TEXTS.pastBookings}</summary>
          <ul>{pastBookings.map(renderBooking)}</ul>
        </details>
      )}
    </section>
  );
}
