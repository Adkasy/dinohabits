import { useRef, type MouseEvent } from "react";

function canOpenDatePicker(input: HTMLInputElement): boolean {
  // On iOS the native date picker opens when the input receives focus.
  return (
    typeof input.showPicker === "function" && !CSS.supports("-webkit-touch-callout: none")
  );
}

export function useDatePicker() {
  const inputRef = useRef<HTMLInputElement>(null);

  function onMouseDown(event: MouseEvent<HTMLElement>) {
    const input = inputRef.current;
    if (event.button === 0 && input && !input.disabled && canOpenDatePicker(input)) {
      event.preventDefault();
    }
  }

  function onClick(event: MouseEvent<HTMLElement>) {
    const input = inputRef.current;
    if (!input || input.disabled) return;
    if (canOpenDatePicker(input)) {
      try {
        if (event.detail > 0 && document.activeElement === input) input.blur();
        input.showPicker();
        event.preventDefault();
        return;
      } catch {
        // Fall back to the browser's default date control.
      }
    }
    if (document.activeElement !== input) input.focus();
  }

  return { inputRef, pickerEvents: { onMouseDown, onClick } };
}
