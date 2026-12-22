import type { InputHTMLAttributes } from "react";

/** A labelled field; what is wrong with it appears right under it. */
export default function Field({
  label,
  name,
  problem,
  className,
  labelClass,
  ...input
}: { label: string; name: string; problem?: string; labelClass: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label>
        <span className={labelClass}>{label}</span>
        <input
          {...input}
          name={name}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${name}-problem` : undefined}
          className={`${className} ${problem ? "outline-2 -outline-offset-2 outline-rose" : ""}`}
        />
      </label>
      {problem ? (
        <p id={`${name}-problem`} className="field-problem mt-1.5 text-[0.9375rem] text-rose">
          {problem}
        </p>
      ) : null}
    </div>
  );
}
