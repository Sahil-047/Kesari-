"use client";

import { ItalicOutlined } from "@ant-design/icons";
import { Button, ColorPicker, Select, Slider } from "antd";
import { useId, type ReactNode } from "react";
import { colourOf, fontOf, FONTS, HOUSE_COLOURS, LETTERS, SIZE, SPACING, WEIGHTS, type FontChoice } from "@/lib/cms/design";

/** Label, optional note, control. */
export function Row({ label, note, htmlFor, children }: { label: string; note?: ReactNode; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="pb-field">
      <div className="pb-field-head">
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span>{label}</span>}
        {note && <small>{note}</small>}
      </div>
      {children}
    </div>
  );
}

/** A slider with its value beside its name. */
function Measure({ label, value, start, min, max, step = 5, unit, onChange }: { label: string; value: unknown; start: number; min: number; max: number; step?: number; unit: string; onChange: (v: number) => void }) {
  const now = typeof value === "number" ? value : start;
  return (
    <Row label={label} note={`${now}${unit}`}>
      <Slider min={min} max={max} step={step} value={now} onChange={onChange} tooltip={{ open: false }} ariaLabelForHandle={label} ariaValueTextFormatterForHandle={(v) => `${v}${unit}`} />
    </Row>
  );
}

/** A percentage of the designed size. */
export const RangeField = ({ label, value, min = SIZE.min, max = SIZE.max, onChange }: { label: string; value: unknown; min?: number; max?: number; onChange: (v: number) => void }) => (
  <Measure label={label} value={value} start={100} min={min} max={max} unit="%" onChange={onChange} />
);

/** Pixels; blank is as designed. */
export const SpaceField = ({ label, value, min = 0, max = 240, onChange }: { label: string; value: unknown; min?: number; max?: number; onChange: (v: number | "") => void }) => {
  const set = typeof value === "number";
  return (
    <Row
      label={label}
      note={
        set ? (
          <>
            {value}px
            <Button size="small" type="link" onClick={() => onChange("")} aria-label={`Reset ${label.toLowerCase()}`}>
              Reset
            </Button>
          </>
        ) : (
          "As designed"
        )
      }
    >
      <Slider min={min} max={max} step={max > 40 ? 4 : 1} value={set ? value : min} onChange={(v: number) => onChange(v)} tooltip={{ open: false }} ariaLabelForHandle={label} ariaValueTextFormatterForHandle={(v) => (set ? `${v}px` : "As designed")} />
    </Row>
  );
};

/** One of the house's colours or any other; cleared, the part keeps its designed colour. */
export function ColourField({ value, onChange }: { value: unknown; onChange: (v: string) => void }) {
  const colour = colourOf(value);
  return (
    <div className="pb-colours">
      {HOUSE_COLOURS.map((c) => (
        <button key={c.value} type="button" style={{ background: c.value }} title={c.label} aria-label={c.label} aria-pressed={colour === c.value} onClick={() => onChange(colour === c.value ? "" : c.value)} />
      ))}
      <ColorPicker
        value={colour || null}
        disabledAlpha
        disabledFormat
        size="small"
        showText={(c) => (colour ? c.toHexString() : "Other")}
        onChangeComplete={(c) => onChange(c.toHexString().slice(0, 7).toLowerCase())}
      />
      {colour && (
        <Button size="small" type="text" onClick={() => onChange("")}>
          Reset
        </Button>
      )}
    </div>
  );
}

const DESIGNED = { value: "", label: "As designed" };

/** Typeface, thickness, letters and sizes of one part of the site. */
export function FontField({ value, follows, onChange }: { value: FontChoice; follows?: string; onChange: (v: FontChoice) => void }) {
  const id = useId();
  const font = fontOf(value.font);
  const set = (patch: FontChoice) => onChange({ ...value, ...patch });
  const weights = font?.weights ?? ["400", "500", "600", "700"];
  const changed = Object.values(value).some((v) => v !== "" && v !== null && v !== undefined && v !== false && v !== 100);
  return (
    <div className="pb-font">
      <Row label="Font" htmlFor={`${id}-font`}>
        <Select
          id={`${id}-font`}
          showSearch
          optionFilterProp="label"
          value={value.font || ""}
          listHeight={340}
          // A thickness the new font does not have goes back to the designed one.
          onChange={(v: string) => set({ font: v, ...(value.weight && !(fontOf(v)?.weights ?? [value.weight]).includes(value.weight) ? { weight: "" } : {}) })}
          options={[{ value: "", label: follows ?? DESIGNED.label }, ...FONTS.map((g) => ({ label: g.label, title: g.label, options: g.fonts.map((f) => ({ value: f.value, label: f.label })) }))]}
          optionRender={(o) => <span style={{ fontFamily: fontOf(o.value)?.css, fontSize: o.value ? 19 : undefined }}>{o.label}</span>}
          labelRender={(o) => <span style={{ fontFamily: fontOf(o.value)?.css, fontSize: o.value ? 18 : undefined }}>{o.label}</span>}
        />
      </Row>
      <div className="pb-pair">
        <Row label="Thickness" htmlFor={`${id}-weight`}>
          <Select id={`${id}-weight`} value={value.weight || ""} onChange={(v: string) => set({ weight: v })} options={[DESIGNED, ...weights.map((w) => ({ value: w, label: WEIGHTS[w] }))]} />
        </Row>
        <Row label="Letters" htmlFor={`${id}-caps`}>
          <Select id={`${id}-caps`} value={value.caps || ""} onChange={(v: string) => set({ caps: v })} options={[DESIGNED, ...LETTERS.map((l) => ({ ...l }))]} />
        </Row>
      </div>
      <Measure label="Size on a computer" value={value.size} start={100} min={SIZE.min} max={SIZE.max} unit="%" onChange={(size) => set({ size })} />
      <Measure label="Size on a phone" value={value.phone} start={100} min={SIZE.min} max={SIZE.max} unit="%" onChange={(phone) => set({ phone })} />
      <Row label="Space between letters" note={typeof value.spacing === "number" ? value.spacing : "As designed"}>
        <Slider min={SPACING.min} max={SPACING.max} step={1} value={value.spacing ?? 0} onChange={(spacing: number) => set({ spacing })} tooltip={{ open: false }} ariaLabelForHandle="Space between letters" />
      </Row>
      <div className="pb-actions">
        <Button size="small" icon={<ItalicOutlined />} type={value.italic ? "primary" : "default"} aria-pressed={Boolean(value.italic)} onClick={() => set({ italic: !value.italic })}>
          Italic
        </Button>
        {changed && (
          <Button size="small" type="text" onClick={() => onChange({})}>
            Reset
          </Button>
        )}
      </div>
    </div>
  );
}
