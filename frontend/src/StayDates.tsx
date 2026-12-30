import { nextDay, type Stay } from "./stay";
import { TEXTS } from "./texts";

interface StayDatesProps {
  stay: Stay;
  onChange: (stay: Stay) => void;
}

export function StayDates({ stay, onChange }: StayDatesProps) {
  function changeCheckIn(checkIn: string) {
    if (!checkIn) return;
    const checkOut = checkIn < stay.checkOut ? stay.checkOut : nextDay(checkIn);
    onChange({ checkIn, checkOut });
  }

  function changeCheckOut(checkOut: string) {
    if (!checkOut) return;
    onChange({ ...stay, checkOut });
  }

  return (
    <div className="fields">
      <label>
        {TEXTS.checkIn}
        <input type="date" value={stay.checkIn} onChange={(event) => changeCheckIn(event.target.value)} />
      </label>
      <label>
        {TEXTS.checkOut}
        <input
          type="date"
          min={nextDay(stay.checkIn)}
          value={stay.checkOut}
          onChange={(event) => changeCheckOut(event.target.value)}
        />
      </label>
    </div>
  );
}
