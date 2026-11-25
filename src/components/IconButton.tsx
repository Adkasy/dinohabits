import { useEffect, useState, type ComponentPropsWithoutRef } from "react";

type IconButtonProps = ComponentPropsWithoutRef<"button"> & {
  tooltip: string;
  tooltipAlign?: "start" | "end";
};

export function IconButton({
  tooltip,
  tooltipAlign = "end",
  className,
  children,
  type = "button",
  ...props
}: IconButtonProps) {
  const [active, setActive] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    if (!active) return;
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(true);
    };
    window.addEventListener("keydown", dismissOnEscape);
    return () => window.removeEventListener("keydown", dismissOnEscape);
  }, [active]);

  return (
    <button
      {...props}
      type={type}
      className={`has-tooltip ${className ?? ""}`}
      onPointerEnter={(event) => {
        if (event.pointerType === "touch") return;
        setActive(true);
        setDismissed(false);
      }}
      onPointerLeave={(event) => setActive(event.currentTarget.matches(":focus-visible"))}
      onFocus={(event) => {
        if (!event.currentTarget.matches(":focus-visible")) return;
        setActive(true);
        setDismissed(false);
      }}
      onBlur={(event) => setActive(event.currentTarget.matches(":hover"))}
    >
      {children}
      {!dismissed && (
        <span className="button-tooltip" data-align={tooltipAlign} aria-hidden="true">
          {tooltip}
        </span>
      )}
    </button>
  );
}
