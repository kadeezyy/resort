import { type FormEvent, useState } from "react";
import { dayOfMonth } from "./calendarMonth";
import { MonthCalendar } from "./MonthCalendar";
import { findPricePeriod, priceOfNight } from "./nightPrices";
import type { House, PricePeriod, PricePeriodRequest } from "./resortApi";
import { today } from "./stay";
import { formatPeriod, TEXTS } from "./texts";
import { useOnLeave } from "./useOnLeave";

interface PricePeriodEditorProps {
  house: House;
  periods: PricePeriod[];
  onSave: (request: PricePeriodRequest, periodId?: number) => Promise<boolean>;
  onDelete: (periodId: number) => Promise<boolean>;
}

/** Dates are chosen in the calendar or typed in the form, a click on a special price opens it for changing. */
export function PricePeriodEditor({ house, periods, onSave, onDelete }: PricePeriodEditorProps) {
  const [openedPeriod, setOpenedPeriod] = useState<PricePeriod>();
  const [firstDay, setFirstDay] = useState("");
  const [lastDay, setLastDay] = useState("");
  const [price, setPrice] = useState("");
  const [isChoosingLastDay, setIsChoosingLastDay] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const currentPeriods = periods.filter((period) => period.lastDay >= today());
  const isFilled = firstDay !== "" && lastDay !== "" && price !== "";
  const isChanged =
    firstDay !== openedPeriod?.firstDay ||
    lastDay !== openedPeriod.lastDay ||
    Number(price) !== openedPeriod.pricePerNight;

  useOnLeave(() => {
    if (isFilled && isChanged && !isSaving) void save();
  });

  function showPeriod(period?: PricePeriod) {
    setOpenedPeriod(period);
    setFirstDay(period?.firstDay ?? "");
    setLastDay(period?.lastDay ?? "");
    setPrice(String(period?.pricePerNight ?? ""));
    setIsChoosingLastDay(false);
  }

  function chooseDay(day: string) {
    if (isChoosingLastDay && day >= firstDay) {
      setLastDay(day);
      setIsChoosingLastDay(false);
      return;
    }

    const period = findPricePeriod(house, day, periods);
    if (period) {
      showPeriod(period);
      return;
    }

    if (openedPeriod) showPeriod(undefined);
    setFirstDay(day);
    setLastDay(day);
    setIsChoosingLastDay(true);
  }

  async function save() {
    setIsSaving(true);
    const request = { houseId: house.id, firstDay, lastDay, pricePerNight: Number(price) };
    if (await onSave(request, openedPeriod?.id)) showPeriod(undefined);
    setIsSaving(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void save();
  }

  async function confirmDelete(period: PricePeriod) {
    if (!window.confirm(TEXTS.confirmDeletePeriod(house, period))) return;
    if (await onDelete(period.id)) showPeriod(undefined);
  }

  function renderDay(day: string) {
    const isSpecial = findPricePeriod(house, day, periods) !== undefined;
    const dayPrice = priceOfNight(house, day, periods);

    return (
      <button
        type="button"
        className={isSpecial ? "day special" : "day"}
        title={TEXTS.priceOfDay(day, dayPrice)}
        aria-label={TEXTS.priceOfDay(day, dayPrice)}
        aria-pressed={firstDay <= day && day <= lastDay}
        aria-current={day === today() ? "date" : undefined}
        onClick={() => chooseDay(day)}
      >
        {dayOfMonth(day)}
        <small>{TEXTS.calendarPrice(dayPrice)}</small>
      </button>
    );
  }

  return (
    <section>
      <h2>{TEXTS.pricePeriodsTitle}</h2>
      <p className="hint">{TEXTS.pricePeriodsHint}</p>

      <div className="price-period-editor">
        <div className="calendar price-calendar">
          <MonthCalendar shownDay={firstDay} renderDay={renderDay} />
          <div className="legend">
            <span className="special">{TEXTS.specialPrice}</span>
            <span className="chosen">{TEXTS.chosen}</span>
          </div>
        </div>

        <div className="price-period-details">
          <form className="booking-form" onSubmit={submit}>
            <h3>{openedPeriod ? TEXTS.openedPricePeriod : TEXTS.newPricePeriod}</h3>
            <div className="fields">
              <label>
                {TEXTS.periodFirstDay}
                <input type="date" required value={firstDay} onChange={(event) => setFirstDay(event.target.value)} />
              </label>
              <label>
                {TEXTS.periodLastDay}
                <input
                  type="date"
                  required
                  min={firstDay}
                  value={lastDay}
                  onChange={(event) => setLastDay(event.target.value)}
                />
              </label>
            </div>
            <label>
              {TEXTS.periodPrice}
              <input
                type="number"
                required
                min={1}
                value={price}
                onChange={(event) => setPrice(event.target.value)}
              />
            </label>
            <div className="actions">
              <button type="submit" className="primary">
                {TEXTS.save}
              </button>
              {openedPeriod && (
                <>
                  <button type="button" onClick={() => confirmDelete(openedPeriod)}>
                    {TEXTS.deletePricePeriod}
                  </button>
                  <button type="button" onClick={() => showPeriod(undefined)}>
                    {TEXTS.close}
                  </button>
                </>
              )}
            </div>
          </form>

          <div className="price-period-list">
            <h3>{TEXTS.savedPricePeriods}</h3>
            {currentPeriods.length === 0 && <p className="hint">{TEXTS.noPricePeriods}</p>}
            {currentPeriods.map((period) => (
              <button
                key={period.id}
                type="button"
                aria-pressed={period.id === openedPeriod?.id}
                onClick={() => showPeriod(period)}
              >
                <span>{formatPeriod(period)}</span>
                <strong>{TEXTS.shortPrice(period.pricePerNight)}</strong>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
