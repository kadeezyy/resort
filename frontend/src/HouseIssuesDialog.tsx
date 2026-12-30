import { HouseBlockForm } from "./HouseBlockForm";
import { HouseNoteForm } from "./HouseNoteForm";
import { ModalDialog } from "./ModalDialog";
import type { House } from "./resortApi";
import { TEXTS } from "./texts";

interface HouseIssuesDialogProps {
  house: House;
  onBlock: (reason: string) => void;
  onUnblock: () => void;
  onSaveNote: (note: string) => void;
  onClose: () => void;
}

export function HouseIssuesDialog({ house, onBlock, onUnblock, onSaveNote, onClose }: HouseIssuesDialogProps) {
  return (
    <ModalDialog title={TEXTS.houseIssues(house)} onClose={onClose}>
      <HouseNoteForm house={house} onSave={onSaveNote} />
      <HouseBlockForm house={house} onBlock={onBlock} onUnblock={onUnblock} onClose={onClose} />
    </ModalDialog>
  );
}
