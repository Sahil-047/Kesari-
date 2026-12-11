"use client";

import { CloseCircleFilled, CloseOutlined, SearchOutlined } from "@ant-design/icons";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

/** One thing the dropdown offers: a filter to add, or a record to open. Enter takes an `exact` one without highlighting it first. */
export type FilterOption = { key: string; label: string; note?: string; media?: ReactNode; exact?: boolean; onPick: () => void };
export type FilterGroup = { title: string; layout?: "chips" | "rows"; options: FilterOption[] };
export type FilterToken = { key: string; label: string; onRemove: () => void };

/**
 * One search bar for a list: type to search, pick a suggestion to add a
 * filter, and every filter in use sits in the bar as a removable tag.
 * It knows nothing about what it filters, so any list can use it.
 */
export default function FilterBar({
  text,
  onText,
  tokens,
  groups,
  onClear,
  placeholder,
}: {
  text: string;
  onText: (value: string) => void;
  tokens: FilterToken[];
  groups: FilterGroup[];
  onClear: () => void;
  placeholder: string;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const shown = groups.filter((g) => g.options.length);
  const flat = shown.flatMap((g) => g.options);
  const current = active >= 0 && active < flat.length ? active : -1;

  const pick = (option: FilterOption) => {
    option.onPick();
    setActive(-1);
    input.current?.focus();
  };

  const move = (to: number) => {
    const next = flat.length ? (to + flat.length) % flat.length : -1;
    setOpen(true);
    setActive(next);
    document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: "nearest" });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      move(current + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(current < 0 ? flat.length - 1 : current - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const option = flat[current] ?? flat.find((o) => o.exact);
      if (open && option) pick(option);
      else setOpen(false);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    } else if (e.key === "Backspace" && !text && tokens.length) {
      tokens[tokens.length - 1].onRemove();
    }
  };

  return (
    <div
      ref={root}
      className="fb"
      onBlur={(e) => {
        if (!root.current?.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div
        className="fb-bar"
        onMouseDown={(e) => {
          // A click anywhere in the bar is a click into the field.
          if (e.target === e.currentTarget) {
            e.preventDefault();
            input.current?.focus();
            setOpen(true);
          }
        }}
      >
        <SearchOutlined className="fb-icon" aria-hidden />
        {tokens.map((t) => (
          <span key={t.key} className="fb-token">
            {t.label}
            <button
              type="button"
              onClick={() => {
                t.onRemove();
                input.current?.focus();
              }}
              aria-label={`Remove filter ${t.label}`}
            >
              <CloseOutlined />
            </button>
          </span>
        ))}
        <input
          ref={input}
          value={text}
          onChange={(e) => {
            onText(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={tokens.length ? "Add a filter or search" : placeholder}
          maxLength={100}
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-label={placeholder}
          aria-expanded={open && flat.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && current >= 0 ? `${id}-${current}` : undefined}
        />
        {(text || tokens.length > 0) && (
          <button
            type="button"
            className="fb-clear"
            onClick={() => {
              onClear();
              input.current?.focus();
            }}
            aria-label="Clear search and filters"
          >
            <CloseCircleFilled />
          </button>
        )}
      </div>
      {open && flat.length > 0 && (
        // Keeps the field focused while the mouse is used in the list.
        <div id={`${id}-list`} role="listbox" aria-label="Suggestions" className="fb-menu" onMouseDown={(e) => e.preventDefault()}>
          {shown.map((g) => (
            <div key={g.title} role="group" aria-label={g.title} className="fb-group" data-layout={g.layout ?? "chips"}>
              <span className="fb-title" aria-hidden>
                {g.title}
              </span>
              <div className="fb-options">
                {g.options.map((o) => {
                  const i = flat.indexOf(o);
                  return (
                    <div key={o.key} id={`${id}-${i}`} role="option" aria-selected={i === current} className="fb-option" onClick={() => pick(o)}>
                      {o.media}
                      <span>{o.label}</span>
                      {o.note && <small>{o.note}</small>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
