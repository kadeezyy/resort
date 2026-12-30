import { useEffect, useRef, useState } from "react";
import { BlockedHousesDialog } from "./BlockedHousesDialog";
import { BookingForm } from "./BookingForm";
import { DayPlan } from "./DayPlan";
import { GuestTable } from "./GuestTable";
import { HouseIssuesDialog } from "./HouseIssuesDialog";
import { HousePanel } from "./HousePanel";
import { HousePrices } from "./HousePrices";
import { OccupancyChart } from "./OccupancyChart";
import {
  addPricePeriod,
  blockHouse,
  type Booking,
  type BookingRequest,
  cancelBooking,
  changeBooking,
  changeHouseNote,
  changeHouseTerms,
  changePricePeriod,
  createBooking,
  deletePricePeriod,
  type House,
  loadBookings,
  loadHouses,
  loadPricePeriods,
  moveBooking,
  type PricePeriod,
  type PricePeriodRequest,
  unblockHouse,
} from "./resortApi";
import { ResortPlan } from "./ResortPlan";
import {
  areCrossing,
  bookingsByHouseId,
  findBookingDuring,
  findFreeHouses,
  leavingBookingsByHouseId,
  nightOf,
  type Stay,
  today,
} from "./stay";
import { TEXTS } from "./texts";
import { TodaySummary } from "./TodaySummary";

type View = "plan" | "chart" | "guests" | "prices";

export function App() {
  const [houses, setHouses] = useState<House[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [pricePeriods, setPricePeriods] = useState<PricePeriod[]>([]);
  const [view, setView] = useState<View>("plan");
  const [stay, setStay] = useState<Stay>(nightOf(today()));
  const [selectedHouseId, setSelectedHouseId] = useState<number>();
  const [openedBookingId, setOpenedBookingId] = useState<number>();
  const [isChoosingCheckOut, setIsChoosingCheckOut] = useState(false);
  const [isBookingShown, setIsBookingShown] = useState(false);
  const [issuesDialogHouseId, setIssuesDialogHouseId] = useState<number>();
  const [isBlockReminderShown, setIsBlockReminderShown] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const bookingPanel = useRef<HTMLDivElement>(null);

  const issuesDialogHouse = houses.find((house) => house.id === issuesDialogHouseId);
  const openedBooking = bookings.find((booking) => booking.id === openedBookingId);
  // An opened booking may be moved, and its house is then shown instead of the chosen one.
  const shownHouseId = openedBooking?.houseId ?? selectedHouseId;
  const selectedHouse = houses.find((house) => house.id === shownHouseId) ?? houses.at(0);
  const selectedHouseBookings = bookings.filter((booking) => booking.houseId === selectedHouse?.id);
  const bookingsDuringStay = bookingsByHouseId(stay, bookings);

  useEffect(() => {
    void openApp();
  }, []);

  async function openApp() {
    const loadedHouses = await reload();
    setIsBlockReminderShown(loadedHouses.some((house) => house.blockReason));
  }

  /** Runs the action and shows the fresh state even after a failure: someone else may have taken the dates. */
  async function run(action: () => Promise<void>): Promise<boolean> {
    let isDone = true;
    setErrorMessage("");
    try {
      await action();
    } catch (error) {
      isDone = false;
      setErrorMessage((error as Error).message);
    }
    await reload();
    return isDone;
  }

  async function reload(): Promise<House[]> {
    let loadedHouses: House[] = [];
    try {
      loadedHouses = await loadHouses();
      setHouses(loadedHouses);
      setPricePeriods(await loadPricePeriods());
      setBookings(await loadBookings());
    } catch (error) {
      setErrorMessage((error as Error).message);
    }
    return loadedHouses;
  }

  function openBooking(booking: Booking) {
    setSelectedHouseId(booking.houseId);
    setOpenedBookingId(booking.id);
    setStay({ checkIn: booking.checkIn, checkOut: booking.checkOut });
    setIsChoosingCheckOut(false);
    showBookingPanel();
  }

  function editNewBooking(houseId: number | undefined, newStay: Stay) {
    setSelectedHouseId(houseId);
    setOpenedBookingId(undefined);
    setStay(newStay);
    setIsBookingShown(true);
  }

  function chooseHouse(houseId: number) {
    editNewBooking(houseId, stay);
    setIsChoosingCheckOut(false);
  }

  /** The first chosen day is the check-in, the next later one in the same house is the check-out. */
  function chooseDay(houseId: number, day: string) {
    const isCheckOut = isChoosingCheckOut && houseId === selectedHouse?.id && day > stay.checkIn;

    editNewBooking(houseId, isCheckOut ? { ...stay, checkOut: day } : nightOf(day));
    setIsChoosingCheckOut(!isCheckOut);
  }

  function startNewBooking() {
    if (view === "prices") setView("plan");
    editNewBooking(selectedHouse?.id, nightOf(today()));
    setIsChoosingCheckOut(false);
    showBookingPanel();
  }

  /** The booking may be scrolled out of the window, so it is brought back once it is drawn. */
  function showBookingPanel() {
    setIsBookingShown(true);
    requestAnimationFrame(() => bookingPanel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }

  async function saveBooking(request: BookingRequest) {
    if (openedBooking) {
      await changeBooking(openedBooking.id, request);
      return;
    }

    const createdBooking = await createBooking(request);
    setOpenedBookingId(createdBooking.id);
  }

  async function confirmCancel(booking: Booking) {
    if (!window.confirm(TEXTS.confirmCancel(booking))) return;
    await cancelBooking(booking.id);
    setIsBookingShown(false);
  }

  async function moveToHouse(booking: Booking, houseId: number) {
    const displacedBookings = bookings.filter((other) => other.houseId === houseId && areCrossing(other, booking));
    const question = TEXTS.confirmMove(
      booking,
      displacedBookings,
      houseNameOf(booking.houseId),
      houseNameOf(houseId),
    );

    if (window.confirm(question)) await run(() => moveBooking(booking.id, houseId));
  }

  function houseNameOf(houseId: number): string {
    return houses.find((house) => house.id === houseId)?.name ?? "";
  }

  async function savePricePeriod(request: PricePeriodRequest, periodId?: number) {
    await (periodId ? changePricePeriod(periodId, request) : addPricePeriod(request));
  }

  async function changeIssues(action: () => Promise<void>) {
    if (await run(action)) setIssuesDialogHouseId(undefined);
  }

  function renderViewButton(buttonView: View, title: string) {
    return (
      <button
        type="button"
        aria-current={buttonView === view ? "page" : undefined}
        onClick={() => setView(buttonView)}
      >
        {title}
      </button>
    );
  }

  const bookingForm = selectedHouse && (
    <div ref={bookingPanel}>
      <BookingForm
        key={openedBooking?.id}
        houses={houses}
        house={selectedHouse}
        stay={stay}
        pricePeriods={pricePeriods}
        isOccupied={
          findBookingDuring(
            stay,
            selectedHouseBookings.filter((booking) => booking.id !== openedBooking?.id),
          ) !== undefined
        }
        openedBooking={openedBooking}
        onChangeHouse={chooseHouse}
        onChangeStay={setStay}
        onSave={(request) => run(() => saveBooking(request))}
        onCancel={(booking) => run(() => confirmCancel(booking))}
      />
    </div>
  );

  return (
    <>
      <header>
        <p className="title">{TEXTS.title}</p>
        <nav>
          {renderViewButton("plan", TEXTS.planView)}
          {renderViewButton("chart", TEXTS.chartView)}
          {renderViewButton("guests", TEXTS.bookings)}
          {renderViewButton("prices", TEXTS.pricesView)}
        </nav>
        <button type="button" className="primary" onClick={startNewBooking}>
          {TEXTS.newBooking}
        </button>
      </header>

      {errorMessage && (
        <p className="warning error-message" role="alert">
          {errorMessage}
        </p>
      )}

      {view === "chart" && (
        <main className="chart-view">
          <div className="content">
            <OccupancyChart
              houses={houses}
              bookings={bookings}
              openedBooking={openedBooking}
              newBookingHouseId={isBookingShown && !openedBooking ? selectedHouse?.id : undefined}
              newBookingStay={stay}
              onChooseDay={chooseDay}
              onOpenBooking={openBooking}
              onMoveBooking={moveToHouse}
            />
            <TodaySummary houses={houses} bookings={bookings} onOpenBooking={openBooking} />
          </div>
          <aside>{bookingForm}</aside>
        </main>
      )}

      {view === "plan" && selectedHouse && (
        <main className="plan-view">
          <div className="ground">
            <div className="ground-title">
              <p>{TEXTS.freeHouses(stay, findFreeHouses(houses, bookingsDuringStay).length, houses.length)}</p>
              <p>{TEXTS.pricesOfDay(stay.checkIn)}</p>
            </div>
            <ResortPlan
              houses={houses}
              night={stay.checkIn}
              pricePeriods={pricePeriods}
              bookingsByHouseId={bookingsDuringStay}
              leavingBookingsByHouseId={leavingBookingsByHouseId(stay.checkIn, bookings)}
              selectedHouseId={selectedHouse.id}
              onChooseHouse={chooseHouse}
              onOpenBooking={openBooking}
              onOpenIssues={setIssuesDialogHouseId}
              onMoveBooking={moveToHouse}
            />
            <p className="hint">{TEXTS.planHint}</p>
          </div>
          <aside>
            <HousePanel
              key={selectedHouse.id}
              house={selectedHouse}
              bookings={selectedHouseBookings}
              stay={stay}
              pricePeriods={pricePeriods}
              bookingForm={bookingForm}
              onChooseDay={(day) => chooseDay(selectedHouse.id, day)}
              onOpenBooking={openBooking}
            />
          </aside>
        </main>
      )}

      {view === "guests" && (
        <main className="guests-view">
          <GuestTable
            houses={houses}
            bookings={bookings}
            openedBooking={isBookingShown ? openedBooking : undefined}
            onOpenBooking={openBooking}
          />
          <aside>
            {isBookingShown ? (
              <>
                {bookingForm}
                <button type="button" onClick={() => setIsBookingShown(false)}>
                  {TEXTS.backToPlan}
                </button>
              </>
            ) : (
              <DayPlan
                houses={houses}
                bookings={bookings}
                pricePeriods={pricePeriods}
                initialDay={stay.checkIn}
                onChooseDay={chooseDay}
                onOpenBooking={openBooking}
                onOpenIssues={setIssuesDialogHouseId}
                onMoveBooking={moveToHouse}
              />
            )}
          </aside>
        </main>
      )}

      {view === "prices" && selectedHouse && (
        <main className="prices-view">
          <HousePrices
            houses={houses}
            initialHouse={selectedHouse}
            pricePeriods={pricePeriods}
            onSaveTerms={(houseId, terms) => run(() => changeHouseTerms(houseId, terms))}
            onSavePeriod={(request, periodId) => run(() => savePricePeriod(request, periodId))}
            onDeletePeriod={(periodId) => run(() => deletePricePeriod(periodId))}
          />
        </main>
      )}

      {isBlockReminderShown && (
        <BlockedHousesDialog
          houses={houses}
          onUnblock={(houseId) => run(() => unblockHouse(houseId))}
          onClose={() => setIsBlockReminderShown(false)}
        />
      )}

      {issuesDialogHouse && (
        <HouseIssuesDialog
          key={issuesDialogHouse.id}
          house={issuesDialogHouse}
          onBlock={(reason) => changeIssues(() => blockHouse(issuesDialogHouse.id, reason))}
          onUnblock={() => changeIssues(() => unblockHouse(issuesDialogHouse.id))}
          onSaveNote={(note) => changeIssues(() => changeHouseNote(issuesDialogHouse.id, note))}
          onClose={() => setIssuesDialogHouseId(undefined)}
        />
      )}
    </>
  );
}
