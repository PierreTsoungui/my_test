import type { SubmitEvent } from "react";
import { Search } from "lucide-react";

import {
  controlActive,
  controlBase,
} from "./filterControlStyles";

interface SearchFieldProps {
  id: string;
  label: string;
  landmarkLabel: string;
  value: string;
  placeholder?: string;
  isActive?: boolean;
  onChange: (value: string) => void;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  disabled?: boolean;
}

export function SearchField({
  id,
  label,
  landmarkLabel,
  value,
  placeholder,
  isActive = false,
  onChange,
  onSubmit,
  disabled = false,
}: SearchFieldProps) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-medium text-muted"
      >
        {label}
      </label>

      <form
        role="search"
        aria-label={landmarkLabel}
        onSubmit={onSubmit}
        className="relative"
      >
        <input
          id={id}
          type="search"
          value={value}
          onChange={(event) =>
            onChange(event.currentTarget.value)
          }
          placeholder={placeholder}
          autoComplete="off"
          disabled={disabled}
          className={`${controlBase} pl-11 pr-3 ${
            isActive ? controlActive : ""
          } disabled:cursor-not-allowed disabled:opacity-50`}
        />

        <button
          type="submit"
          aria-label="Suche starten"
          title="Suche starten"
          disabled={disabled}
          className="absolute left-1 top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Search size={17} aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}