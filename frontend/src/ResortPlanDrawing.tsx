import { HOUSE_AREAS, PLAN_SIZE } from "./resortPlanLayout";
import { TEXTS } from "./texts";

const MAIN_WALKWAY = "M180 8V672";

const SIDE_WALKWAYS = [
  "M180 20H550V44M330 20V44",
  "M180 159H225",
  "M180 298H665M550 298V274",
  "M180 344H550V368M330 344V368",
  "M180 483H225",
  "M180 622H665M550 622V598",
  "M180 652H320C410 652 375 785 420 785",
].join("");

const BUILDING_OUTLINES = "M225 44H655V274H225zM225 368H655V598H225zM420 700H655V870H420zM20 672H340V932H20z";
const UNNAMED_ROOMS = "M203 672H254V787H203zM254 672H340V842H254zM20 842H254V868H296V890H20z";
const TOILETS = "M254 842H296V868H254zM296 842H340V890H296z";
const MAIN_BUILDING_WALLS = "M20 787H157V672M254 787V842H20M20 890H340";
const DOORWAYS = "M161 672H199M254 795V834M165 842H203";

/** Walls, walkways and shared rooms of the resort, drawn from the owner's hand sketch. */
export function ResortPlanDrawing() {
  return (
    <svg viewBox={`0 0 ${PLAN_SIZE.width} ${PLAN_SIZE.height}`} aria-hidden="true">
      <path className="walkway-edge main-walkway" d={MAIN_WALKWAY} />
      <path className="walkway-edge" d={SIDE_WALKWAYS} />
      <path className="walkway main-walkway" d={MAIN_WALKWAY} />
      <path className="walkway" d={SIDE_WALKWAYS} />

      <path className="floor" d={BUILDING_OUTLINES} />
      <path className="unnamed-room" d={UNNAMED_ROOMS} />
      <path className="inner-wall" d={UNNAMED_ROOMS} />
      <path className="inner-wall" d={TOILETS} />
      <path className="inner-wall" d={MAIN_BUILDING_WALLS} />
      {Object.entries(HOUSE_AREAS).map(([houseId, area]) => (
        <rect key={houseId} className="inner-wall" x={area.left} y={area.top} width={area.width} height={area.height} />
      ))}
      <path className="outer-wall" d={BUILDING_OUTLINES} />
      <path className="doorway" d={DOORWAYS} />

      <text x="137" y="822">{TEXTS.hall}</text>
      <text x="180" y="919">{TEXTS.entrance}</text>
      <text className="toilet" x="275" y="861">{TEXTS.toilet}</text>
      <text className="toilet" x="318" y="872">{TEXTS.toilet}</text>
      <text className="building" x="20" y="166">{TEXTS.upperBuilding}</text>
      <text className="building" x="20" y="490">{TEXTS.lowerBuilding}</text>
      <text className="building" x="356" y="925">{TEXTS.mainBuilding}</text>
    </svg>
  );
}
