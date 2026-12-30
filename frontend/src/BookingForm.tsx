import { type FormEvent, useState } from "react";
import { completePhone } from "./guestPhone";
import { nightPricesOf } from "./nightPrices";
import { isPriceSet, remainingPaymentOf } from "./payment";
import type { Booking, BookingRequest, House, PricePeriod } from "./resortApi";
import { countNights, MAX_NIGHTS, type Stay } from "./stay";
import { StayDates } from "./StayDates";
import { TEXTS } from "./texts";
import { WhatsAppLink } from "./WhatsAppLink";

const PHONE_PATTERN = String.raw`\s*\+?[\d\s\(\)\-]{5,30}`;

interface BookingFormProps {
  houses: House[];
  house: House;
  stay: Stay;
  pricePeriods: PricePeriod[];
  isOccupied: boolean;
  openedBooking?: Booking;
  onChangeHouse: (houseId: number) => void;
  onChangeStay: (stay: Stay) => void;
  onSave: (request: BookingRequest) => void;
  onCancel: (booking: Booking) => void;
}

export function BookingForm({
  houses,
  house,
  stay,
  pricePeriods,
  isOccupied,
  openedBooking,
  onChangeHouse,
  onChangeStay,
  onSave,
  onCancel,
}: BookingFormProps) {
  const [guestName, setGuestName] = useState(openedBooking?.guestName ?? "");
  const [guestPhone, setGuestPhone] = useState(openedBooking?.guestPhone ?? "");
  const [prepayment, setPrepayment] = useState(String(openedBooking?.prepayment || ""));

  const blockReason = openedBooking ? null : house.blockReason;
  const isTooLong = countNights(stay) > MAX_NIGHTS;
  const nightPrices = isTooLong ? [] : nightPricesOf(stay, house, pricePeriods, openedBooking);

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave({ ...stay, houseId: house.id, guestName, guestPhone, prepayment: Number(prepayment) });
  }

  return (
    <form className="booking-form" onSubmit={submit}>
      {openedBooking ? (
        <h2>{TEXTS.openedBooking(house, openedBooking)}</h2>
      ) : (
        <>
          <h2>{TEXTS.newBooking}</h2>
          <label>
            {TEXTS.house}
            <select value={house.id} onChange={(event) => onChangeHouse(Number(event.target.value))}>
              {houses.map((offeredHouse) => (
                <option key={offeredHouse.id} value={offeredHouse.id}>
                  {TEXTS.offeredHouse(offeredHouse)}
                </option>
              ))}
            </select>
          </label>
        </>
      )}

      {blockReason && <p className="warning">{TEXTS.houseBlocked(blockReason)}</p>}
      <StayDates stay={stay} onChange={onChangeStay} />
      {isOccupied && <p className="warning">{TEXTS.datesOccupied}</p>}
      {isTooLong && <p className="warning">{TEXTS.stayTooLong}</p>}

      <label>
        {TEXTS.guestName}
        <input
          required
          maxLength={200}
          autoComplete="off"
          value={guestName}
          onChange={(event) => setGuestName(event.target.value)}
        />
      </label>
      <div className="fields">
        <label className="wide">
          {TEXTS.guestPhone}
          <input
            type="tel"
            pattern={PHONE_PATTERN}
            placeholder={TEXTS.guestPhonePlaceholder}
            title={TEXTS.guestPhoneHint}
            autoComplete="off"
            value={guestPhone}
            onChange={(event) => setGuestPhone(completePhone(event.target.value, guestPhone))}
          />
        </label>
        <label>
          {TEXTS.prepayment}
          <input
            type="number"
            min={0}
            placeholder={TEXTS.prepaymentPlaceholder}
            value={prepayment}
            onChange={(event) => setPrepayment(event.target.value)}
          />
        </label>
      </div>
      {openedBooking && <WhatsAppLink phone={guestPhone} />}

      {!isPriceSet(nightPrices) && (
        <p className="hint">
          {TEXTS.nights(nightPrices.length)}. {TEXTS.priceRequired}
        </p>
      )}
      {nightPrices.length > 0 && isPriceSet(nightPrices) && (
        <p className="payment">
          <span>{TEXTS.totalPrice(nightPrices)}</span>
          <strong>
            {TEXTS.remainingPayment(remainingPaymentOf({ nightPrices, prepayment: Number(prepayment) }))}
          </strong>
        </p>
      )}

      <div className="actions">
        <button type="submit" className="primary" disabled={isOccupied || isTooLong || blockReason !== null}>
          {openedBooking ? TEXTS.save : TEXTS.book}
        </button>
        {openedBooking && (
          <button type="button" onClick={() => onCancel(openedBooking)}>
            {TEXTS.cancelBooking}
          </button>
        )}
      </div>
    </form>
  );
}
