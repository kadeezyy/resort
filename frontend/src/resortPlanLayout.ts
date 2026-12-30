import { TEXTS } from "./texts";

/** All sizes are in units of the plan drawing, so the drawing and the buttons over it always match. */
export const PLAN_SIZE = { width: 675, height: 950 };

export interface PlanArea {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Rooms by house id. */
export const HOUSE_AREAS: Record<number, PlanArea> = {
  1: { left: 440, top: 44, width: 215, height: 115 },
  2: { left: 225, top: 44, width: 215, height: 115 },
  3: { left: 440, top: 159, width: 215, height: 115 },
  4: { left: 225, top: 159, width: 215, height: 115 },
  5: { left: 440, top: 368, width: 215, height: 115 },
  6: { left: 225, top: 368, width: 215, height: 115 },
  7: { left: 440, top: 483, width: 215, height: 115 },
  8: { left: 225, top: 483, width: 215, height: 115 },
  9: { left: 420, top: 700, width: 235, height: 170 },
  10: { left: 20, top: 672, width: 137, height: 115 },
};

export const HOUSE_GROUPS = [
  { title: TEXTS.upperBuilding, houseIds: [1, 2, 3, 4] },
  { title: TEXTS.lowerBuilding, houseIds: [5, 6, 7, 8] },
  { title: TEXTS.otherBuildings, houseIds: [9, 10] },
];
