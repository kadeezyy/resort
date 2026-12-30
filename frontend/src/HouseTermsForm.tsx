import { type FormEvent, useState } from "react";
import type { House, HouseTerms } from "./resortApi";
import { TEXTS } from "./texts";
import { useOnLeave } from "./useOnLeave";

interface HouseTermsFormProps {
  house: House;
  onSave: (terms: HouseTerms) => void;
}

export function HouseTermsForm({ house, onSave }: HouseTermsFormProps) {
  const [editedPrice, setEditedPrice] = useState<string>();
  const [editedCapacity, setEditedCapacity] = useState<string>();

  const pricePerNight = editedPrice ?? String(house.pricePerNight);
  const capacity = editedCapacity ?? String(house.capacity);
  const isChanged = Number(pricePerNight) !== house.pricePerNight || Number(capacity) !== house.capacity;
  const isFilled = pricePerNight !== "" && capacity !== "";

  useOnLeave(() => {
    if (isChanged && isFilled) save();
  });

  function save() {
    onSave({ pricePerNight: Number(pricePerNight), capacity: Number(capacity) });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    save();
  }

  return (
    <form className="house-terms" onSubmit={submit}>
      <label>
        {TEXTS.pricePerNight}
        <input
          type="number"
          min={0}
          required
          value={pricePerNight}
          onChange={(event) => setEditedPrice(event.target.value)}
        />
      </label>
      <label>
        {TEXTS.capacity}
        <input
          type="number"
          min={1}
          required
          value={capacity}
          onChange={(event) => setEditedCapacity(event.target.value)}
        />
      </label>
      <button type="submit" disabled={!isChanged}>
        {TEXTS.save}
      </button>
    </form>
  );
}
