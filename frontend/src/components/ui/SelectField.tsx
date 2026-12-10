import { ChevronDown } from "lucide-react";

import {
  controlActive,
  controlBase,
} from "./filterControlStyles";

import "./SelectField.css";

export type SelectOption<T extends string> = {
  value: T;
  label: string;
  disabled?: boolean;
};

interface SelectFieldProps<T extends string> {
  id: string;
  label: string;
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  isActive?: boolean;
  disabled?: boolean;
}

export function SelectField<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
  isActive = false,
  disabled = false,
}: SelectFieldProps<T>) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-medium text-muted"
      >
        {label}
      </label>

      <div className="relative">
        <select
          id={id}
          value={value}
          disabled={disabled}
          onChange={(event) =>
            onChange(event.currentTarget.value as T)
          }
          className={`filter-select ${controlBase} pr-10 ${
            isActive ? controlActive : ""
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>

        <ChevronDown
          size={16}
          aria-hidden="true"
          className="filter-select-icon pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
        />
      </div>
    </div>
  );
}