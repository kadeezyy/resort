import { type DragEvent, useRef, useState } from "react";
import type { Booking } from "./resortApi";

/** Lets a booking be dragged from its house and dropped on another one. */
export function useBookingDrag(onMoveBooking: (booking: Booking, houseId: number) => void) {
  // Not a state: a quick gesture reaches the other house before the page is drawn again.
  const draggedBooking = useRef<Booking>(null);
  const [targetHouseId, setTargetHouseId] = useState<number>();

  function stopDragging() {
    draggedBooking.current = null;
    setTargetHouseId(undefined);
  }

  function dragSourceProps(booking: Booking | undefined) {
    return {
      draggable: booking !== undefined,
      onDragStart: (event: DragEvent) => {
        event.dataTransfer.effectAllowed = "move";
        draggedBooking.current = booking ?? null;
      },
      onDragEnd: stopDragging,
    };
  }

  function dropTargetProps(houseId: number) {
    function acceptBooking(event: DragEvent) {
      if (!draggedBooking.current || draggedBooking.current.houseId === houseId) return;
      event.preventDefault();
      setTargetHouseId(houseId);
    }

    return {
      onDragEnter: acceptBooking,
      onDragOver: acceptBooking,
      onDragLeave: () => setTargetHouseId(undefined),
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        const booking = draggedBooking.current;
        stopDragging();
        if (booking) onMoveBooking(booking, houseId);
      },
    };
  }

  return { targetHouseId, dragSourceProps, dropTargetProps };
}
