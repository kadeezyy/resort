import { moveBooking } from "./bookingMoves";
import { cancelBooking, changeBooking, createBooking, listBookings } from "./bookings";
import { blockHouse, changeHouseTerms, changeNote, listHouses, unblockHouse } from "./houses";
import { addPricePeriod, changePricePeriod, deletePricePeriod, listPricePeriods } from "./pricePeriods";
import { readFields } from "./requestFields";
import { VIOLATIONS, ViolationError, violationResponse } from "./violations";

interface Route {
  method: "GET" | "POST" | "PUT" | "DELETE";
  address: URLPattern;
  answer: (database: D1Database, request: Request, id: number) => Promise<object | void>;
}

const HOUSES = new URLPattern({ pathname: "/api/houses" });
const HOUSE = new URLPattern({ pathname: "/api/houses/:id(\\d+)" });
const HOUSE_BLOCK = new URLPattern({ pathname: "/api/houses/:id(\\d+)/block" });
const HOUSE_NOTE = new URLPattern({ pathname: "/api/houses/:id(\\d+)/note" });
const BOOKINGS = new URLPattern({ pathname: "/api/bookings" });
const BOOKING = new URLPattern({ pathname: "/api/bookings/:id(\\d+)" });
const BOOKING_HOUSE = new URLPattern({ pathname: "/api/bookings/:id(\\d+)/house" });
const PRICE_PERIODS = new URLPattern({ pathname: "/api/price-periods" });
const PRICE_PERIOD = new URLPattern({ pathname: "/api/price-periods/:id(\\d+)" });

const ROUTES: Route[] = [
  { method: "GET", address: HOUSES, answer: listHouses },
  {
    method: "PUT",
    address: HOUSE,
    answer: async (database, request, id) => changeHouseTerms(database, id, await readFields(request)),
  },
  {
    method: "PUT",
    address: HOUSE_BLOCK,
    answer: async (database, request, id) => blockHouse(database, id, await readFields(request)),
  },
  { method: "DELETE", address: HOUSE_BLOCK, answer: (database, _, id) => unblockHouse(database, id) },
  {
    method: "PUT",
    address: HOUSE_NOTE,
    answer: async (database, request, id) => changeNote(database, id, await readFields(request)),
  },

  { method: "GET", address: BOOKINGS, answer: listBookings },
  {
    method: "POST",
    address: BOOKINGS,
    answer: async (database, request) => createBooking(database, await readFields(request)),
  },
  {
    method: "PUT",
    address: BOOKING,
    answer: async (database, request, id) => changeBooking(database, id, await readFields(request)),
  },
  { method: "DELETE", address: BOOKING, answer: (database, _, id) => cancelBooking(database, id) },
  {
    method: "PUT",
    address: BOOKING_HOUSE,
    answer: async (database, request, id) => moveBooking(database, id, await readFields(request)),
  },

  { method: "GET", address: PRICE_PERIODS, answer: listPricePeriods },
  {
    method: "POST",
    address: PRICE_PERIODS,
    answer: async (database, request) => addPricePeriod(database, await readFields(request)),
  },
  {
    method: "PUT",
    address: PRICE_PERIOD,
    answer: async (database, request, id) => changePricePeriod(database, id, await readFields(request)),
  },
  { method: "DELETE", address: PRICE_PERIOD, answer: (database, _, id) => deletePricePeriod(database, id) },
];

export async function answerApi(request: Request, database: D1Database): Promise<Response> {
  try {
    const result = await runRoute(request, database);
    return result ? Response.json(result) : new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof ViolationError) {
      return violationResponse(error.violation);
    }
    throw error;
  }
}

async function runRoute(request: Request, database: D1Database): Promise<object | void> {
  const route = ROUTES.find(({ method, address }) => method === request.method && address.test(request.url));
  if (!route) {
    throw new ViolationError(VIOLATIONS.addressNotFound);
  }

  const id = Number(route.address.exec(request.url)?.pathname.groups.id);
  return route.answer(database, request, id);
}
