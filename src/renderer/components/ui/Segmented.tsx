import React from "react";

interface SegmentedProps<T extends string> {
  readonly label: string;
  readonly value: T;
  readonly options: ReadonlyArray<{ readonly value: T; readonly label: string }>;
  readonly onChange: (value: T) => void;
  /** Lay options out in a 3-column grid when they would not fit on one line. */
  readonly isGrid?: boolean;
}

export function Segmented<T extends string>({ label, value, options, onChange, isGrid = false }: SegmentedProps<T>): React.ReactElement {
  return (
    <div className={isGrid ? "segmented segmented-grid" : "segmented"} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({ label, value, options, onChange }: SegmentedProps<T>): React.ReactElement {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}
