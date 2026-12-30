import { type CSSProperties, type MouseEvent, useState } from "react";
import { type CursorPosition, HouseIssuesTooltip } from "./HouseIssuesTooltip";
import { priceOfNight } from "./nightPrices";
import type { Booking, House, PricePeriod } from "./resortApi";
import { ResortPlanDrawing } from "./ResortPlanDrawing";
import { HOUSE_AREAS, PLAN_SIZE } from "./resortPlanLayout";
import { TEXTS } from "./texts";
import { useBookingDrag } from "./useBookingDrag";

interface ResortPlanProps {
  houses: House[];
  /** The night whose prices are shown. */
  night: string;
  pricePeriods: PricePeriod[];
  bookingsByHouseId: Map<number, Booking>;
  leavingBookingsByHouseId: Map<number, Booking>;
  selectedHouseId?: number;
  onChooseHouse: (houseId: number) => void;
  onOpenBooking: (booking: Booking) => void;
  onOpenIssues: (houseId: number) => void;
  onMoveBooking: (booking: Booking, houseId: number) => void;
}

export function ResortPlan({
  houses,
  night,
  pricePeriods,
  bookingsByHouseId,
  leavingBookingsByHouseId,
  selectedHouseId,
  onChooseHouse,
  onOpenBooking,
  onOpenIssues,
  onMoveBooking,
}: ResortPlanProps) {
  const [hoveredHouseId, setHoveredHouseId] = useState<number>();
  const [cursor, setCursor] = useState<CursorPosition>({ clientX: 0, clientY: 0 });
  const { targetHouseId, dragSourceProps, dropTargetProps } = useBookingDrag(onMoveBooking);

  const hoveredHouse = houses.find((house) => house.id === hoveredHouseId);

  function followCursor({ clientX, clientY }: MouseEvent, houseId: number) {
    setHoveredHouseId(houseId);
    setCursor({ clientX, clientY });
  }

  function openIssues(event: MouseEvent, houseId: number) {
    event.preventDefault();
    setHoveredHouseId(undefined);
    onOpenIssues(houseId);
  }

  return (
    <section className="plan" aria-label={TEXTS.plan}>
      <ResortPlanDrawing />

      {houses.map((house) => {
        const booking = bookingsByHouseId.get(house.id);
        const leavingBooking = leavingBookingsByHouseId.get(house.id);

        return (
          <button
            key={house.id}
            type="button"
            className={roomClassName(house, booking, leavingBooking)}
            data-drop-target={house.id === targetHouseId}
            style={positionOnPlan(house.id)}
            aria-pressed={house.id === selectedHouseId}
            onClick={() => (booking ? onOpenBooking(booking) : onChooseHouse(house.id))}
            onContextMenu={(event) => openIssues(event, house.id)}
            onMouseMove={(event) => followCursor(event, house.id)}
            onMouseLeave={() => setHoveredHouseId(undefined)}
            {...dragSourceProps(booking)}
            {...dropTargetProps(house.id)}
          >
            <strong>{house.name}</strong>
            {!house.blockReason && (
              <span className="price">{TEXTS.shortPrice(priceOfNight(house, night, pricePeriods))}</span>
            )}
            <span className="detail">{TEXTS.houseState(house, booking, leavingBooking)}</span>
            <span className="marks">
              {house.blockReason && <span className="block" role="img" aria-label={house.blockReason} />}
              {house.note && <span className="note" role="img" aria-label={house.note} />}
            </span>
          </button>
        );
      })}

      {hoveredHouse && <HouseIssuesTooltip house={hoveredHouse} cursor={cursor} />}
    </section>
  );
}

function roomClassName(house: House, booking?: Booking, leavingBooking?: Booking): string {
  if (booking) return "room occupied";
  if (house.blockReason) return "room blocked";
  return leavingBooking ? "room leaving" : "room free";
}

function positionOnPlan(houseId: number): CSSProperties {
  const area = HOUSE_AREAS[houseId];

  return {
    left: toPercent(area.left, PLAN_SIZE.width),
    top: toPercent(area.top, PLAN_SIZE.height),
    width: toPercent(area.width, PLAN_SIZE.width),
    height: toPercent(area.height, PLAN_SIZE.height),
  };
}

function toPercent(length: number, planLength: number): string {
  return `${(length / planLength) * 100}%`;
}
