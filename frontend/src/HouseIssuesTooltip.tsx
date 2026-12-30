import type { CSSProperties } from "react";
import type { House } from "./resortApi";

const TOOLTIP_WIDTH = 280;
const CURSOR_GAP = 22;
const LOWEST_SHARE_OF_WINDOW = 0.75;

export interface CursorPosition {
  clientX: number;
  clientY: number;
}

interface HouseIssuesTooltipProps {
  house: House;
  cursor: CursorPosition;
}

export function HouseIssuesTooltip({ house, cursor }: HouseIssuesTooltipProps) {
  return (
    <div className="issues-tooltip" style={positionAtCursor(cursor)}>
      {house.blockReason && <p className="block">{house.blockReason}</p>}
      {house.note && <p className="note">{house.note}</p>}
    </div>
  );
}

/** Below the cursor, but above it at the bottom of the window, where the text would be cut off. */
function positionAtCursor({ clientX, clientY }: CursorPosition): CSSProperties {
  const left = Math.min(clientX, window.innerWidth - TOOLTIP_WIDTH - CURSOR_GAP);

  return clientY < window.innerHeight * LOWEST_SHARE_OF_WINDOW
    ? { left, maxWidth: TOOLTIP_WIDTH, top: clientY + CURSOR_GAP }
    : { left, maxWidth: TOOLTIP_WIDTH, bottom: window.innerHeight - clientY + CURSOR_GAP };
}
