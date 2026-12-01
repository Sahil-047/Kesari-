"use client";

import { useState, type FormEvent } from "react";
import { api, ApiRequestError } from "@/lib/api/client";
import { useCatalogue } from "@/context/CatalogueContext";
import { STORES } from "@/lib/store/catalogue";
import { PinIcon } from "./icons";

/**
 * 11 · Stores and appointments. Location list beside a short form (city, date, occasion).
 * Mobile: the city list becomes the picker, then the form.
 */
export default function AppointmentBooking({
  headingLevel = 2,
  city: cityParam,
  occasion: occasionParam,
}: {
  headingLevel?: 1 | 2;
  city?: string | null;
  occasion?: string | null;
}) {
  const initialCity = STORES.find((s) => s.city === cityParam)?.city ?? STORES[0].city;
  const { occasions: OCCASIONS } = useCatalogue();
  const initialOccasion = OCCASIONS.find((o) => o === occasionParam) ?? "";
  const [city, setCity] = useState(initialCity);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const H = headingLevel === 1 ? "h1" : "h2";

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setState("sending");
    setError(null);
    try {
      // Uses the existing enquiry endpoint until appointments get their own API.
      await api.post(
        "/enquiries",
        {
          name: form.get("name"),
          email: form.get("email"),
          weddingDate: form.get("date") || undefined,
          note: [
            `Appointment request · ${city}`,
            form.get("occasion") ? `Occasion: ${form.get("occasion")}` : "",
            form.get("phone") ? `Phone: ${form.get("phone")}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
          website: form.get("website") || undefined,
        },
        false,
      );
      setState("sent");
    } catch (err) {
      setState("idle");
      setError(
        err instanceof ApiRequestError && err.details?.[0]
          ? err.details[0].message
          : "The request could not be sent. Please try again in a moment.",
      );
    }
  };

  return (
    <section id="stores" className="section scroll-mt-24 bg-champagne/45" aria-labelledby="stores-title">
      <div className="container-x grid gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <p className="eyebrow">Stores and appointments</p>
          <H id="stores-title" className="display mt-3 text-[2.2rem] lg:text-[3rem]">
            Visit the atelier
          </H>
          <p className="lede mt-4 max-w-md">Choose where you would like to meet us. Every sitting is by appointment.</p>

          <fieldset className="mt-8">
            <legend className="field-label mb-3">Choose a location</legend>
            <ul className="divide-y divide-hairline border-y border-hairline">
              {STORES.map((s) => {
                const selected = s.city === city;
                return (
                  <li key={s.city}>
                    <label className={`flex cursor-pointer gap-4 py-5 transition-colors ${selected ? "" : "opacity-75 hover:opacity-100"}`}>
                      <input
                        type="radio"
                        name="location"
                        value={s.city}
                        checked={selected}
                        onChange={() => setCity(s.city)}
                        className="mt-2 h-4 w-4 shrink-0 accent-[var(--burgundy)]"
                      />
                      <span className="flex-1">
                        <span className="block font-serif text-[1.5rem] leading-tight text-burgundy">{s.city}</span>
                        <span className="mt-1 block text-[0.95rem] text-ink">{s.name}</span>
                        <span className="block text-sm text-ink-muted">{s.address}</span>
                        <span className="block text-sm text-ink-muted">{s.hours}</span>
                        {s.mapsQuery ? (
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.mapsQuery)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-link mt-1"
                          >
                            <PinIcon /> Get directions
                          </a>
                        ) : null}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        </div>

        <div className="lg:col-span-6 lg:col-start-7">
          <div className="bg-ivory p-6 sm:p-10">
            {state === "sent" ? (
              <div role="status">
                <p className="eyebrow">Request received</p>
                <p className="display mt-3 text-[2rem]">Thank you. The atelier will confirm your sitting within a day.</p>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="grid gap-6 sm:grid-cols-2">
                <p className="sm:col-span-2 font-serif text-[1.5rem] text-burgundy">
                  Book an appointment · <span className="italic">{city}</span>
                </p>
                <label>
                  <span className="field-label">Preferred date</span>
                  <input type="date" name="date" required className="field" />
                </label>
                <label>
                  <span className="field-label">Occasion</span>
                  <select name="occasion" defaultValue={initialOccasion} required className="field">
                    <option value="" disabled>
                      Choose
                    </option>
                    {OCCASIONS.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
                <label className="sm:col-span-2">
                  <span className="field-label">Full name</span>
                  <input name="name" required autoComplete="name" className="field" />
                </label>
                <label>
                  <span className="field-label">Email</span>
                  <input type="email" name="email" required autoComplete="email" inputMode="email" className="field" />
                </label>
                <label>
                  <span className="field-label">Phone</span>
                  <input type="tel" name="phone" autoComplete="tel" inputMode="tel" className="field" />
                </label>
                {/* Honeypot */}
                <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
                {error ? (
                  <p role="alert" className="sm:col-span-2 text-sm text-rose">
                    {error}
                  </p>
                ) : null}
                <div className="sm:col-span-2">
                  <button type="submit" className="btn w-full sm:w-auto" disabled={state === "sending"}>
                    {state === "sending" ? "Sending…" : "Book an appointment"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
