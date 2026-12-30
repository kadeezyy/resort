import { useState } from "react";
import { HouseTermsForm } from "./HouseTermsForm";
import { PricePeriodEditor } from "./PricePeriodEditor";
import type { House, HouseTerms, PricePeriod, PricePeriodRequest } from "./resortApi";
import { TEXTS } from "./texts";

interface HousePricesProps {
  houses: House[];
  initialHouse: House;
  pricePeriods: PricePeriod[];
  onSaveTerms: (houseId: number, terms: HouseTerms) => void;
  onSavePeriod: (request: PricePeriodRequest, periodId?: number) => Promise<boolean>;
  onDeletePeriod: (periodId: number) => Promise<boolean>;
}

/** Prices of one chosen house: the usual one and special ones for certain dates. */
export function HousePrices({
  houses,
  initialHouse,
  pricePeriods,
  onSaveTerms,
  onSavePeriod,
  onDeletePeriod,
}: HousePricesProps) {
  const [chosenHouseId, setChosenHouseId] = useState(initialHouse.id);

  const house = houses.find(({ id }) => id === chosenHouseId) ?? initialHouse;

  return (
    <>
      <nav className="house-list" aria-label={TEXTS.houses}>
        {houses.map(({ id, name, pricePerNight }) => (
          <button key={id} type="button" aria-pressed={id === house.id} onClick={() => setChosenHouseId(id)}>
            <strong>{name}</strong>
            <span>{TEXTS.shortPrice(pricePerNight)}</span>
          </button>
        ))}
      </nav>

      <div className="house-prices" key={house.id}>
        <section>
          <h1>{house.name}</h1>
          <HouseTermsForm house={house} onSave={(terms) => onSaveTerms(house.id, terms)} />
          <p className="hint">{TEXTS.priceHint}</p>
        </section>

        <PricePeriodEditor
          house={house}
          periods={pricePeriods.filter(({ houseId }) => houseId === house.id)}
          onSave={onSavePeriod}
          onDelete={onDeletePeriod}
        />
      </div>
    </>
  );
}
