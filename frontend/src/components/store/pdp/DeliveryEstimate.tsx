"use client";

import { useState, type FormEvent } from "react";
import CountrySelect from "@/components/store/CountrySelect";
import { nudge } from "@/lib/store/forms";
import { useStore } from "@/context/StoreContext";
import type { Status } from "@/lib/store/catalogue";

function addDays(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

/** 8 · Delivery estimate by country or pincode. Windows are configured in lib/store/region.ts. */
export default function DeliveryEstimate({ status }: { status: Status }) {
  const { region } = useStore();
  const [pin, setPin] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [lo, hi] = status === "ready" ? region.readyDays : region.madeWeeks.map((w) => w * 7);
  const span =
    status === "ready"
      ? `${region.readyDays[0]}–${region.readyDays[1]} working days`
      : `${region.madeWeeks[0]}–${region.madeWeeks[1]} weeks`;

  const check = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[1-9]\d{5}$/.test(pin)) {
      setError("Enter a 6-digit pincode.");
      setResult(null);
      nudge(document.querySelector("#pincode"));
      return;
    }
    setError(null);
    const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
    setResult(`Arrives between ${fmt.format(addDays(lo))} and ${fmt.format(addDays(hi))} to ${pin}.`);
  };

  return (
    <div className="bg-champagne/45 px-4 py-4 lg:px-5">
      <div className="flex items-center justify-between gap-4">
        <p className="text-[1rem] leading-snug text-ink">
          {status === "ready" ? "Delivered in " : "Made and delivered in "}
          {span}
        </p>
        <CountrySelect />
      </div>
      {region.code === "IN" ? (
        <form onSubmit={check} className="mt-2 flex">
          <input
            id="pincode"
            value={pin}
            onChange={(e) => (setPin(e.target.value.replace(/\D/g, "").slice(0, 6)), setError(null), setResult(null))}
            inputMode="numeric"
            autoComplete="postal-code"
            aria-label="Pincode"
            placeholder="Pincode"
            className="min-h-11 min-w-0 flex-1 bg-ivory px-4 text-[1rem] placeholder:text-ink-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-burgundy"
            aria-invalid={Boolean(error)}
            aria-describedby="pin-msg"
          />
          <button type="submit" className="min-h-11 bg-ivory px-5 text-[0.9375rem] text-burgundy transition-colors duration-300 hover:bg-burgundy hover:text-ivory">
            Check
          </button>
        </form>
      ) : null}
      <p key={error ?? result} id="pin-msg" className={`field-problem text-[0.9375rem] empty:hidden ${error ? "text-rose" : "text-ink"} mt-3`} role="status">
        {error ?? result}
      </p>
    </div>
  );
}
