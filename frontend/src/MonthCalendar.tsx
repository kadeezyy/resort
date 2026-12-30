import { type ReactNode, useEffect, useState } from "react";
import { daysOf, formatMonth, monthOf, shiftMonth, weekdayNumber } from "./calendarMonth";
import { today } from "./stay";
import { TEXTS } from "./texts";

interface MonthCalendarProps {
  /** The calendar turns to the month of this day when it changes and stays where it is when it is empty. */
  shownDay: string;
  renderDay: (day: string) => ReactNode;
}

export function MonthCalendar({ shownDay, renderDay }: MonthCalendarProps) {
  const [visibleMonth, setVisibleMonth] = useState(monthOf(shownDay || today()));

  useEffect(() => {
    if (shownDay) setVisibleMonth(monthOf(shownDay));
  }, [shownDay]);

  return (
    <>
      <div className="month">
        <button
          type="button"
          aria-label={TEXTS.previousMonth}
          onClick={() => setVisibleMonth(shiftMonth(visibleMonth, -1))}
        >
          ‹
        </button>
        <strong>{formatMonth(visibleMonth)}</strong>
        <button type="button" aria-label={TEXTS.nextMonth} onClick={() => setVisibleMonth(shiftMonth(visibleMonth, 1))}>
          ›
        </button>
      </div>

      <div className="days">
        {TEXTS.weekdays.map((weekday) => (
          <span key={weekday} className="weekday">
            {weekday}
          </span>
        ))}
        {daysOf(visibleMonth).map((day) => (
          <div key={day} style={{ gridColumnStart: weekdayNumber(day) }}>
            {renderDay(day)}
          </div>
        ))}
      </div>
    </>
  );
}
