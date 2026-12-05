"use client";

import { useId } from "react";

interface FontSizeFieldProps {
  value: unknown;
  onChange: (value: unknown) => void;
  readOnly?: boolean;
}

const FONT_SIZE_PRESETS = [12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 56, 64, 72];

function normalizeValue(value: unknown): number | undefined {
  const parsed = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(parsed)) return undefined;
  return Math.max(8, Math.min(160, parsed));
}

export function FontSizeField({ value, onChange, readOnly = false }: FontSizeFieldProps) {
  const inputId = useId();
  const normalized = normalizeValue(value);
  const sliderValue = normalized ?? 16;

  const setSize = (next: number) => {
    if (!Number.isFinite(next)) return;
    onChange(Math.max(8, Math.min(160, next)));
  };

  return (
    <div className="lander-font-size-field">
      <div className="lander-font-size-field__topline">
        <label className="lander-font-size-field__label" htmlFor={inputId}>
          Font size
        </label>
        <div className="lander-font-size-field__number-wrap">
          <input
            id={inputId}
            type="number"
            min={8}
            max={160}
            step={0.5}
            inputMode="decimal"
            value={normalized ?? ""}
            placeholder="Auto"
            disabled={readOnly}
            onChange={(event) => {
              const next = event.currentTarget.value;
              if (next === "") {
                onChange(undefined);
                return;
              }
              const parsed = Number(next);
              if (Number.isFinite(parsed)) setSize(parsed);
            }}
          />
          <span>unit below</span>
        </div>
      </div>

      <input
        className="lander-font-size-field__range"
        type="range"
        min={8}
        max={160}
        step={0.5}
        value={sliderValue}
        disabled={readOnly}
        aria-label="Font size slider"
        onChange={(event) => setSize(Number(event.currentTarget.value))}
      />

      <div className="lander-font-size-field__scale">
        <span>8</span>
        <span>{normalized === undefined ? "Using preset / inherited size" : `${normalized}`}</span>
        <span>160</span>
      </div>

      <div className="lander-font-size-field__presets" aria-label="Common font sizes">
        {FONT_SIZE_PRESETS.map((preset) => (
          <button
            type="button"
            key={preset}
            disabled={readOnly}
            aria-pressed={normalized === preset}
            className={normalized === preset ? "is-active" : ""}
            onClick={() => setSize(preset)}
          >
            {preset}
          </button>
        ))}
        <button
          type="button"
          className="is-reset"
          disabled={readOnly || normalized === undefined}
          onClick={() => onChange(undefined)}
        >
          Reset
        </button>
      </div>
    </div>
  );
}
