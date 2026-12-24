import type { Request } from "express";
import CustomError from "./customError.js";

/** Sent by the Studio with a save: the `updatedAt` of the record as the editor opened it. */
export const BASE_VERSION_HEADER = "X-Base-Updated-At";

/** The version the caller's edit was based on, if it sent one. */
export const baseVersionOf = (req: Request) => req.get(BASE_VERSION_HEADER) || undefined;

/**
 * Refuses a save made on top of an older copy, so two people editing the same
 * record never overwrite each other without knowing. Callers that send no
 * version (scripts, older screens) save as before.
 */
export function assertUnchanged(base: string | undefined, current: Date | undefined, what: string) {
  if (!base || !current) return;
  if (new Date(base).getTime() !== new Date(current).getTime()) {
    throw CustomError.conflict(
      `Someone else saved this ${what} after you opened it. Reload to see their changes, then make yours again.`,
    );
  }
}
