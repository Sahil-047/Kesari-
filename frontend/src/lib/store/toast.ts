/** Short messages shown over the shop. Call from anywhere; `Toaster` in the store layout draws them. */

export type ToastAction = { label: string; href: string } | { label: string; onClick: () => void };
export type ToastKind = "success" | "saved" | "error";
export type ToastItem = {
  id: number;
  kind: ToastKind;
  text: string;
  action?: ToastAction;
  /** Stays until it is closed: for a failure the visitor has to act on. */
  stay?: boolean;
  leaving?: boolean;
};
type Options = Pick<ToastItem, "action" | "stay">;

/** More than this covers the page on a phone. */
const MOST = 3;
/** Matches the `toast-out` animation in globals.css. */
const LEAVE_MS = 260;

let items: ToastItem[] = [];
let next = 1;
const listeners = new Set<() => void>();
const set = (value: ToastItem[]) => {
  items = value;
  listeners.forEach((l) => l());
};

export const toastStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  get: () => items,
  none: [] as ToastItem[],
};

function dismiss(id: number) {
  if (!items.some((t) => t.id === id && !t.leaving)) return;
  set(items.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
  setTimeout(() => set(items.filter((t) => t.id !== id)), LEAVE_MS);
}

function show(kind: ToastKind, text: string, options: Options = {}) {
  // Nobody is drawing them (the Studio preview): do not keep them for later.
  if (!listeners.size) return;
  // The same message again replaces the first one, so pressing twice never piles them up.
  const rest = items.filter((t) => t.text !== text);
  set([{ id: next++, kind, text, ...options }, ...rest]);
  // Something worked, so an earlier problem is over.
  if (kind !== "error") toast.clearErrors();
  items.filter((t) => !t.leaving).slice(MOST).forEach((t) => dismiss(t.id));
}

export const toast = {
  success: (text: string, options?: Options) => show("success", text, options),
  saved: (text: string, options?: Options) => show("saved", text, options),
  error: (text: string, options?: Options) => show("error", text, options),
  dismiss,
  /** Clears old problems before another try. */
  clearErrors: () => items.filter((t) => t.kind === "error").forEach((t) => dismiss(t.id)),
};
