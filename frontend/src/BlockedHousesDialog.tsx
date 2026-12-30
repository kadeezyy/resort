import { ModalDialog } from "./ModalDialog";
import type { House } from "./resortApi";
import { TEXTS } from "./texts";

interface BlockedHousesDialogProps {
  houses: House[];
  onUnblock: (houseId: number) => void;
  onClose: () => void;
}

export function BlockedHousesDialog({ houses, onUnblock, onClose }: BlockedHousesDialogProps) {
  const blockedHouses = houses.filter((house) => house.blockReason);

  return (
    <ModalDialog title={TEXTS.blockedHouses} onClose={onClose}>
      {blockedHouses.length === 0 && <p>{TEXTS.allProblemsFixed}</p>}
      <ul className="blocked-houses">
        {blockedHouses.map((house) => (
          <li key={house.id}>
            <strong>{house.name}</strong>
            <span>{house.blockReason}</span>
            <button type="button" onClick={() => onUnblock(house.id)}>
              {TEXTS.problemFixed}
            </button>
          </li>
        ))}
      </ul>
      <div className="actions">
        <button type="button" className="primary" onClick={onClose}>
          {TEXTS.close}
        </button>
      </div>
    </ModalDialog>
  );
}
