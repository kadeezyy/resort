import { type ReactNode, useEffect, useRef } from "react";

interface ModalDialogProps {
  title: string;
  children: ReactNode;
  onClose: () => void;
}

export function ModalDialog({ title, children, onClose }: ModalDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
    // Otherwise the first button gets the focus, and an accidental Enter presses it.
    dialog.current?.focus();
  }, []);

  return (
    <dialog ref={dialog} tabIndex={-1} aria-label={title} onClose={onClose}>
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}
