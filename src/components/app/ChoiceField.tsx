import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";

/** In-place, themed choices avoid native browser sheets and nested dialogs. */
export function ChoiceField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-2">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <Button
        type="button"
        variant="secondary"
        className="h-11 w-full justify-between"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="truncate">
          {options.find((option) => option.value === value)?.label ?? value}
        </span>
        <ChevronDown className="size-4 shrink-0" />
      </Button>
      {open && (
        <div
          role="radiogroup"
          aria-label={`${label} choices`}
          className="scroll-fade max-h-60 overflow-y-auto rounded-xl border border-border bg-secondary p-1"
        >
          {options.map((option) => (
            <Button
              type="button"
              key={option.value}
              role="radio"
              aria-checked={value === option.value}
              variant="ghost"
              className="h-11 w-full justify-between"
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
            >
              <span className="truncate">{option.label}</span>
              {value === option.value && <Check className="size-4 shrink-0 text-accent" />}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
