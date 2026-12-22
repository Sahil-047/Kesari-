"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { NAV_TYPE } from "@/lib/store/shopFont";
import { toast, toastStore, type ToastItem, type ToastKind } from "@/lib/store/toast";
import { CloseIcon } from "./icons";

/** Time to read it; longer when there is something to press. */
const readFor = (t: ToastItem) => (t.kind === "error" ? 7000 : t.action ? 5500 : 3800);

/** The messages, just under the header and in the middle: prices, sizes and forms are on the right. */
export default function Toaster() {
  const items = useSyncExternalStore(toastStore.subscribe, toastStore.get, () => toastStore.none);
  return (
    <section
      aria-label="Messages"
      className={`${NAV_TYPE} follow-header pointer-events-none fixed inset-x-3 top-[calc(var(--header-offset)+3.25rem)] z-[90] sm:inset-x-0 sm:mx-auto sm:w-[25rem]`}
    >
      <ul aria-live="polite" aria-relevant="additions">
        {items.map((t) => (
          <Message key={t.id} item={t} />
        ))}
      </ul>
    </section>
  );
}

const ACTION =
  "-my-1 inline-flex min-h-11 shrink-0 items-center px-2 text-[0.9375rem] underline decoration-1 underline-offset-4 transition-opacity duration-300 hover:opacity-70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current";

function Message({ item }: { item: ToastItem }) {
  const { id, kind, text, action, stay, leaving } = item;
  const [held, setHeld] = useState(false);
  const wait = readFor(item);

  // The clock stops while the mouse or the keyboard is on the message.
  useEffect(() => {
    if (held || stay || leaving) return;
    const timer = setTimeout(() => toast.dismiss(id), wait);
    return () => clearTimeout(timer);
  }, [held, stay, leaving, id, wait]);

  const bad = kind === "error";
  return (
    <li className="toast" data-leaving={leaving || undefined}>
      <div className="min-h-0">
        <div className="pb-2">
          <div
            role={bad ? "alert" : undefined}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
            onPointerLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={() => setHeld(false)}
            className={`toast-card flex items-center gap-3 py-2.5 pl-4 pr-1.5 shadow-[0_14px_40px_-12px_rgba(42,33,30,0.45)] ${leaving ? "" : "pointer-events-auto"} ${
              bad ? "bg-ivory text-ink" : "bg-burgundy text-ivory"
            }`}
          >
            <Mark kind={kind} />
            <p className="min-w-0 flex-1 text-pretty py-1.5 text-[0.9375rem] leading-snug">{text}</p>
            {action ? (
              "href" in action ? (
                action.href.startsWith("http") ? (
                  <a href={action.href} target="_blank" rel="noreferrer" className={ACTION}>
                    {action.label}
                  </a>
                ) : (
                  <Link href={action.href} onClick={() => toast.dismiss(id)} className={ACTION}>
                    {action.label}
                  </Link>
                )
              ) : (
                <button type="button" onClick={() => (action.onClick(), toast.dismiss(id))} className={ACTION}>
                  {action.label}
                </button>
              )
            ) : null}
            <button
              type="button"
              onClick={() => toast.dismiss(id)}
              aria-label="Close message"
              className="grid h-11 w-9 shrink-0 place-items-center opacity-60 transition-opacity duration-300 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

/** A round mark that pops in; its tick or exclamation then draws itself, and the heart beats once. */
function Mark({ kind }: { kind: ToastKind }) {
  return (
    <span aria-hidden className={`toast-mark grid h-8 w-8 shrink-0 place-items-center rounded-full ${kind === "error" ? "bg-rose text-ivory" : "bg-ivory text-burgundy"}`}>
      <svg viewBox="0 0 24 24" className="h-[1.125rem] w-[1.125rem]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {kind === "saved" ? (
          <path className="toast-heart" fill="currentColor" stroke="none" d="M12 20s-7.5-4.6-7.5-10.1A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z" />
        ) : kind === "error" ? (
          <>
            <path className="toast-draw" pathLength={1} d="M12 5.5v8" />
            <path className="toast-draw" pathLength={1} d="M12 18v.2" />
          </>
        ) : (
          <path className="toast-draw" pathLength={1} d="m5.5 12.5 4.3 4.3 8.7-9.3" />
        )}
      </svg>
    </span>
  );
}
