import { useState } from "react";
import { paymentStateOf, remainingPaymentOf } from "./payment";
import type { Booking, House } from "./resortApi";
import { today } from "./stay";
import { TEXTS } from "./texts";

const NOT_DIGITS = /\D/g;
const LOCAL_PHONE_PREFIX = /^0+/;

type GuestFilter = "current" | "owing" | "past";

interface GuestTableProps {
  houses: House[];
  bookings: Booking[];
  openedBooking?: Booking;
  onOpenBooking: (booking: Booking) => void;
}

export function GuestTable({ houses, bookings, openedBooking, onOpenBooking }: GuestTableProps) {
  const [searchText, setSearchText] = useState("");
  const [filter, setFilter] = useState<GuestFilter>("current");

  const foundBookings = bookings.filter(
    (booking) => isInFilter(booking, filter) && isGuestFound(booking, searchText),
  );
  const totalDebt = bookings.map(remainingPaymentOf).reduce((sum, debt) => sum + Math.max(debt, 0), 0);

  function renderFilter(value: GuestFilter, title: string) {
    return (
      <button type="button" aria-pressed={value === filter} onClick={() => setFilter(value)}>
        {title}
      </button>
    );
  }

  function renderBooking(booking: Booking) {
    return (
      <tr
        key={booking.id}
        className={booking.id === openedBooking?.id ? "opened" : undefined}
        onClick={() => onOpenBooking(booking)}
      >
        <td className="guest">
          <button type="button">{booking.guestName}</button>
        </td>
        <td className="phone">{booking.guestPhone}</td>
        <td className="house">{houses.find((house) => house.id === booking.houseId)?.name}</td>
        <td className="dates">{TEXTS.shortStay(booking)}</td>
        <td className="amount prepayment">{TEXTS.amount(booking.prepayment)}</td>
        <td className="amount total">{TEXTS.shortTotalPrice(booking)}</td>
        <td className={`amount remaining ${paymentStateOf(booking)}`}>{TEXTS.shortPayment(booking)}</td>
      </tr>
    );
  }

  return (
    <section className="guests">
      <div className="guests-title">
        <h1>{TEXTS.bookings}</h1>
        <p>
          {TEXTS.totalDebt} <strong>{TEXTS.amount(totalDebt)}</strong>
        </p>
      </div>
      <div className="guests-tools">
        <input
          type="search"
          aria-label={TEXTS.searchGuest}
          placeholder={TEXTS.searchGuest}
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <div className="switch">
          {renderFilter("current", TEXTS.currentBookings)}
          {renderFilter("owing", TEXTS.owingBookings)}
          {renderFilter("past", TEXTS.pastBookings)}
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>{TEXTS.guest}</th>
            <th>{TEXTS.guestPhone}</th>
            <th>{TEXTS.house}</th>
            <th>{TEXTS.dates}</th>
            <th className="amount">{TEXTS.prepayment}</th>
            <th className="amount">{TEXTS.total}</th>
            <th className="amount">{TEXTS.remaining}</th>
          </tr>
        </thead>
        {groupByVisitStage(foundBookings).map(({ title, groupBookings }) => (
          <tbody key={title}>
            <tr className="group">
              <th colSpan={7}>{title}</th>
            </tr>
            {groupBookings.map(renderBooking)}
          </tbody>
        ))}
      </table>
      {foundBookings.length === 0 && <p className="hint">{TEXTS.nothingFound}</p>}
    </section>
  );
}

function isInFilter(booking: Booking, filter: GuestFilter): boolean {
  switch (filter) {
    case "current":
      return booking.checkOut >= today();
    case "owing":
      return remainingPaymentOf(booking) > 0;
    case "past":
      return booking.checkOut < today();
  }
}

/** Phones are compared by digits, and a local number (0700...) finds the same international one (+996700...). */
function isGuestFound(booking: Booking, searchText: string): boolean {
  const searchedName = searchText.trim().toLowerCase();
  const searchedDigits = searchText.replace(NOT_DIGITS, "").replace(LOCAL_PHONE_PREFIX, "");

  return (
    booking.guestName.toLowerCase().includes(searchedName) ||
    (searchedDigits !== "" && booking.guestPhone.replace(NOT_DIGITS, "").includes(searchedDigits))
  );
}

function groupByVisitStage(bookings: Booking[]) {
  const currentDate = today();
  const stages = [
    {
      title: TEXTS.stayingNow,
      groupBookings: bookings.filter(({ checkIn, checkOut }) => checkIn < currentDate && currentDate < checkOut),
    },
    { title: TEXTS.leavingToday, groupBookings: bookings.filter(({ checkOut }) => checkOut === currentDate) },
    { title: TEXTS.arrivingToday, groupBookings: bookings.filter(({ checkIn }) => checkIn === currentDate) },
    { title: TEXTS.arrivingSoon, groupBookings: bookings.filter(({ checkIn }) => checkIn > currentDate) },
    { title: TEXTS.alreadyLeft, groupBookings: bookings.filter(({ checkOut }) => checkOut < currentDate) },
  ];

  return stages.filter(({ groupBookings }) => groupBookings.length > 0);
}
