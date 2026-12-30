import { type FormEvent, useState } from "react";
import type { House } from "./resortApi";
import { TEXTS } from "./texts";

const MAX_OWN_REASON_LENGTH = 200;
const REASON_SEPARATOR = ", ";

interface HouseBlockFormProps {
  house: House;
  onBlock: (reason: string) => void;
  onUnblock: () => void;
  onClose: () => void;
}

export function HouseBlockForm({ house, onBlock, onUnblock, onClose }: HouseBlockFormProps) {
  const savedReasons = house.blockReason?.split(REASON_SEPARATOR) ?? [];
  const [commonReasons, setCommonReasons] = useState(savedReasons.filter(isCommon));
  const [ownReason, setOwnReason] = useState(
    savedReasons.filter((reason) => !isCommon(reason)).join(REASON_SEPARATOR),
  );

  const blockReason = [...commonReasons, ownReason.trim()].filter(Boolean).join(REASON_SEPARATOR);

  function toggleReason(reason: string) {
    setCommonReasons(
      commonReasons.includes(reason)
        ? commonReasons.filter((chosenReason) => chosenReason !== reason)
        : [...commonReasons, reason],
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    onBlock(blockReason);
  }

  return (
    <form onSubmit={submit}>
      <p>{TEXTS.chooseBlockReasons}</p>
      <div className="block-reasons">
        {TEXTS.commonBlockReasons.map((reason) => (
          <button
            key={reason}
            type="button"
            aria-pressed={commonReasons.includes(reason)}
            onClick={() => toggleReason(reason)}
          >
            {reason}
          </button>
        ))}
      </div>
      <label>
        {TEXTS.ownBlockReason}
        <input
          maxLength={MAX_OWN_REASON_LENGTH}
          autoComplete="off"
          value={ownReason}
          onChange={(event) => setOwnReason(event.target.value)}
        />
      </label>
      <p className="hint">{TEXTS.blockHint}</p>
      <div className="actions">
        <button type="submit" className="primary" disabled={!blockReason}>
          {house.blockReason ? TEXTS.save : TEXTS.blockHouse}
        </button>
        {house.blockReason && (
          <button type="button" onClick={onUnblock}>
            {TEXTS.problemFixed}
          </button>
        )}
        <button type="button" onClick={onClose}>
          {TEXTS.close}
        </button>
      </div>
    </form>
  );
}

function isCommon(reason: string): boolean {
  return TEXTS.commonBlockReasons.includes(reason);
}
