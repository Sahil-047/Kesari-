"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useCatalogue, useSite } from "@/context/CatalogueContext";
import { api } from "@/lib/api/client";
import { failed, failure, findProblems, nudge, pointOut, problemsFrom, rules, type Problems } from "@/lib/store/forms";
import { SHOP } from "@/lib/store/shopFont";
import { toast } from "@/lib/store/toast";
import { whatsappLink } from "@/lib/store/site";
import { clockTime, dayName, localTime, today } from "@/lib/store/sittings";
import Calendar from "./booking/Calendar";
import Clock from "./booking/Clock";
import Dropdown from "./booking/Dropdown";
import Field from "./Field";
import { BODY, SOLID, TITLE } from "./sections/look";

const FIELD =
  "min-h-13 w-full bg-champagne/45 px-4 text-[1rem] text-ink transition-colors duration-300 hover:bg-champagne/65 focus-visible:bg-champagne/65 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-burgundy";
const LABEL = "mb-2 block text-[0.9375rem] text-ink-muted";
const PANEL = "bg-champagne/45 px-4 py-7 sm:p-9 lg:p-10";

/** Always offered, whatever the catalogue lists, so the form can be sent. */
const OCCASIONS = ["Bridal", "Groom", "Wedding guest", "Festive", "Something else"];

const still = () => () => {};

/**
 * 11 · Book a Private Consultation. There is no shop to visit, so every sitting is a video
 * call: choose a day on the calendar, a time on the clock, then leave a name.
 */
export default function AppointmentBooking({ headingLevel = 2, occasion: occasionParam }: { headingLevel?: 1 | 2; occasion?: string | null }) {
  const catalogue = useCatalogue();
  const occasions = [...new Set([...OCCASIONS.slice(0, -1), ...catalogue.occasions, ...OCCASIONS.slice(-1)])];
  // The server does not know today's date, so the calendar fills in once the page is live.
  const now = useSyncExternalStore(still, today, () => "");
  const [day, setDay] = useState("");
  const [time, setTime] = useState<{ hour: number | null; minute: number }>({ hour: null, minute: 0 });
  const [occasion, setOccasion] = useState(occasions.find((o) => o === occasionParam) ?? "");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [problems, setProblems] = useState<Problems>({});
  const { contact } = useSite();
  const days = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLDivElement>(null);
  const occasionField = useRef<HTMLDivElement>(null);
  const H = headingLevel === 1 ? "h1" : "h2";

  const timeText = time.hour === null ? "" : clockTime(time.hour, time.minute);
  const local = day && time.hour !== null ? localTime(day, time.hour, time.minute) : "";
  const chosen = [day && dayName(day), timeText].filter(Boolean).join(", ");

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    const form = new FormData(el);
    const found = findProblems(form, { name: rules.name, email: rules.email, phone: rules.phoneOptional });
    if (!occasion) found.occasion = "Please choose an occasion.";
    setProblems(found);
    toast.clearErrors();
    // From the top of the form down: the day, the time, then the fields.
    const missing = !day ? days : !timeText ? clock : null;
    if (missing) {
      toast.error(day ? "Please choose a time on the clock." : "Please choose a day on the calendar.");
      missing.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return nudge(missing.current);
    }
    if (Object.keys(found).length) {
      pointOut(el, found);
      if (found.occasion) nudge(occasionField.current);
      if (Object.keys(found).length === 1 && found.occasion) occasionField.current?.querySelector("button")?.focus();
      return;
    }
    setState("sending");
    try {
      // Uses the existing enquiry endpoint until appointments get their own API.
      await api.post(
        "/enquiries",
        {
          name: form.get("name"),
          email: form.get("email"),
          weddingDate: day,
          note: [
            "Video sitting request",
            `When: ${dayName(day)} ${day.slice(0, 4)}, ${timeText} India time`,
            local ? `Their time: ${local}` : "",
            `Occasion: ${occasion}`,
            form.get("phone") ? `Phone: ${form.get("phone")}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
          website: form.get("website") || undefined,
        },
        false,
      );
      setState("sent");
      toast.success("Your request is sent.");
      requestAnimationFrame(() => document.getElementById("book")?.scrollIntoView({ block: "start" }));
    } catch (err) {
      setState("idle");
      const refused = problemsFrom(err, ["name", "email"]);
      setProblems(refused);
      if (Object.keys(refused).length) return pointOut(el, refused);
      const whatsapp = whatsappLink(contact.whatsapp, `Hello Kesari, I would like to book a private consultation on ${chosen} India time.`);
      failed(failure(err), whatsapp ? { label: "WhatsApp", href: whatsapp } : undefined);
    }
  };

  /** A field being corrected stops being marked. */
  const clear = (name: string) => {
    if (problems[name]) setProblems(Object.fromEntries(Object.entries(problems).filter(([k]) => k !== name)));
  };

  return (
    <section id="book" className={`${SHOP} scroll-mt-24 px-1.5 pb-20 pt-10 lg:px-5 lg:pb-28 lg:pt-14`} aria-labelledby="book-title">
      <div className="mx-auto max-w-[76rem]">
        {state === "sent" ? (
          <div role="status" className="px-2.5 py-10 text-center">
            <H id="book-title" className={TITLE}>
              Thank you
            </H>
            <p className={`mx-auto mt-5 max-w-[30rem] text-balance ${BODY}`}>
              We have your request for {chosen} India time. The atelier will write to confirm it and send your video link.
            </p>
          </div>
        ) : (
          <>
            <div className="px-2.5 text-center">
              <H id="book-title" className={TITLE}>
                Book a Private Consultation
              </H>
              <p className={`mx-auto mt-4 max-w-[30rem] text-balance ${BODY}`}>Meet the atelier over video, from wherever you are.</p>
            </div>

            <form noValidate onSubmit={onSubmit} onInput={(e) => clear((e.target as HTMLInputElement).name)} className="mt-10 lg:mt-12">
              <div className="grid gap-1.5 lg:grid-cols-[1.25fr_1fr]">
                <div ref={days} className={PANEL}>
                  <Calendar now={now} value={day} onChange={setDay} />
                </div>
                <div ref={clock} className={`${PANEL} flex flex-col justify-between gap-7`}>
                  <div className="flex items-baseline justify-between gap-4">
                    <p aria-live="polite" className="text-[1.5rem] font-medium tracking-[-0.02em] text-burgundy lg:text-[1.75rem]">
                      {timeText || "Time"}
                    </p>
                    <p className="text-right text-[0.9375rem] text-ink-muted">{local ? `${local}, your time` : "India time"}</p>
                  </div>
                  <Clock hour={time.hour} minute={time.minute} onChange={(hour, minute) => setTime({ hour, minute })} />
                </div>
              </div>

              <div className="mt-10 grid gap-x-1.5 gap-y-6 px-2.5 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4 lg:px-0">
                <Field label="Full name" name="name" required maxLength={120} autoComplete="name" problem={problems.name} labelClass={LABEL} className={FIELD} />
                <Field label="Email" name="email" type="email" required autoComplete="email" inputMode="email" problem={problems.email} labelClass={LABEL} className={FIELD} />
                <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" inputMode="tel" problem={problems.phone} labelClass={LABEL} className={FIELD} />
                <div ref={occasionField}>
                  <Dropdown
                    label="Occasion"
                    labelClass={LABEL}
                    fieldClass={`${FIELD} ${problems.occasion ? "outline-2 -outline-offset-2 outline-rose" : ""}`}
                    options={occasions}
                    value={occasion}
                    onChange={(o) => (setOccasion(o), clear("occasion"))}
                  />
                  {problems.occasion ? <p className="field-problem mt-1.5 text-[0.9375rem] text-rose">{problems.occasion}</p> : null}
                </div>
                {/* Honeypot */}
                <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
              </div>

              <div className="mt-9 flex flex-col items-center gap-5 px-2.5 text-center">
                <p className="min-h-7 text-[1.125rem] text-burgundy">{chosen}</p>
                <button type="submit" className={`${SOLID} w-full sm:w-auto sm:min-w-64`} disabled={state === "sending"}>
                  {state === "sending" ? "Sending…" : "Request this consultation"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
