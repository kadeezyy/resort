import { useEffect, useRef } from "react";

/** Runs the action of the last render when the component disappears, for example when another house is opened. */
export function useOnLeave(action: () => void) {
  const lastAction = useRef(action);

  useEffect(() => {
    lastAction.current = action;
  });

  useEffect(() => () => lastAction.current(), []);
}
