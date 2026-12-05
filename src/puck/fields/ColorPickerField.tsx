"use client";

type ColorPickerFieldProps = {
  value: unknown;
  onChange: (value: string) => void;
  readOnly?: boolean;
};

function toPickerHex(value: string): string {
  if (/^#[\da-f]{6}$/i.test(value)) return value;
  if (/^#[\da-f]{3}$/i.test(value)) {
    return `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`;
  }
  return "#000000";
}

export function ColorPickerField({ value, onChange, readOnly }: ColorPickerFieldProps) {
  const textValue = typeof value === "string" ? value : "";

  return (
    <div className="flex w-full items-center gap-2">
      <input
        aria-label="Choose color"
        type="color"
        value={toPickerHex(textValue)}
        disabled={readOnly}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-11 shrink-0 cursor-pointer rounded border border-neutral-300 bg-white p-1 disabled:cursor-not-allowed disabled:opacity-50"
      />
      <input
        aria-label="Color value"
        type="text"
        value={textValue}
        disabled={readOnly}
        onChange={(event) => onChange(event.target.value)}
        placeholder="#ffffff or rgba(...)"
        className="h-9 min-w-0 flex-1 rounded border border-neutral-300 bg-white px-2 text-sm text-neutral-900 shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
      />
    </div>
  );
}
