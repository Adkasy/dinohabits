import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

export function SelectField({ className, ...props }: ComponentProps<"select">) {
  return (
    <span className={`select-field ${className ?? ""}`}>
      <select {...props} />
      <ChevronDown size={16} aria-hidden="true" />
    </span>
  );
}
