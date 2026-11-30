import { useEffect, useRef } from "react";

/**
 * Attaches a listener for a Calcite custom event (e.g. "calciteSelectChange") to the element in
 * `ref`. Uses addEventListener directly, which works reliably for web component events.
 */
export default function useCalciteEvent(ref, eventName, handler) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const listener = (event) => handlerRef.current?.(event);
    element.addEventListener(eventName, listener);
    return () => element.removeEventListener(eventName, listener);
  }, [ref, eventName]);
}
