import { ApiRequestError } from "@/lib/api/client";
import { toast, type ToastAction } from "./toast";

/** What is wrong with each field, by the field's name. */
export type Problems = Record<string, string>;
type Rule = (value: string) => string | undefined;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** The same pattern the API checks. */
const PHONE = /^\+?[0-9 ()-]{7,20}$/;

const email = (v: string) => (EMAIL.test(v) ? undefined : "Please check this email address.");
const phone = (v: string) => (PHONE.test(v) ? undefined : "Please check this phone number.");

export const rules = {
  name: (v) => (v ? undefined : "Please add your full name."),
  email: (v) => (v ? email(v) : "Please add your email."),
  emailOptional: (v) => (v ? email(v) : undefined),
  phone: (v) => (v ? phone(v) : "Please add your phone number."),
  phoneOptional: (v) => (v ? phone(v) : undefined),
} satisfies Record<string, Rule>;

export function findProblems(data: FormData, checks: Record<string, Rule>): Problems {
  const found: Problems = {};
  for (const [name, rule] of Object.entries(checks)) {
    const problem = rule(String(data.get(name) ?? "").trim());
    if (problem) found[name] = problem;
  }
  return found;
}

/** A small sideways shake on the thing that needs attention. */
export function nudge(el: Element | null | undefined) {
  if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  el.animate(
    [0, -6, 5, -3, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
    { duration: 380, easing: "ease-out" },
  );
}

/** Says what is wrong, then takes the visitor to the first field that needs them. */
export function pointOut(form: HTMLFormElement, problems: Problems) {
  const names = Object.keys(problems);
  toast.error(names.length === 1 ? problems[names[0]] : `Please check the ${names.length} marked fields.`);
  const fields = names.map((n) => form.elements.namedItem(n)).filter((f) => f instanceof HTMLElement);
  fields.forEach(nudge);
  fields[0]?.focus();
}

/** The API's complaints about fields this form has ("customer.phone" belongs to `phone`). */
export function problemsFrom(err: unknown, names: string[]): Problems {
  const found: Problems = {};
  if (err instanceof ApiRequestError)
    for (const d of err.details ?? []) {
      const name = d.path.split(".").at(-1) ?? "";
      if (names.includes(name) && !found[name]) found[name] = d.message;
    }
  return found;
}

/** One plain sentence for a request that failed, by what went wrong. */
export function failure(err: unknown): string {
  if (typeof navigator !== "undefined" && !navigator.onLine) return "You are offline. Connect to the internet and try again.";
  if (!(err instanceof ApiRequestError)) return "Something went wrong. Please try again.";
  if (err.status === 0) return "We could not reach the atelier. Check your connection and try again.";
  if (err.status === 429) return err.message || "Too many tries at once. Please wait a few minutes and try again.";
  if (err.status >= 500) return "Something went wrong on our side. Please try again.";
  return err.details?.[0]?.message ?? err.message;
}

/** A failed request: stays on screen until it is closed or tried again. */
export const failed = (text: string, action?: ToastAction) => toast.error(text, { stay: true, action });
