import { type FormEvent, useState } from "react";
import type { House } from "./resortApi";
import { TEXTS } from "./texts";

const MAX_NOTE_LENGTH = 200;

interface HouseNoteFormProps {
  house: House;
  onSave: (note: string) => void;
}

/** An empty note removes the saved one. */
export function HouseNoteForm({ house, onSave }: HouseNoteFormProps) {
  const savedNote = house.note ?? "";
  const [note, setNote] = useState(savedNote);

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave(note);
  }

  return (
    <form className="house-note" onSubmit={submit}>
      <label>
        {TEXTS.houseNote}
        <input
          maxLength={MAX_NOTE_LENGTH}
          placeholder={TEXTS.houseNotePlaceholder}
          autoComplete="off"
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
      <button type="submit" disabled={note.trim() === savedNote}>
        {TEXTS.save}
      </button>
    </form>
  );
}
