// The SimBrief Pilot ID as entered on the keypad. Pure.

/** A Pilot ID is digits only, at most this many. */
export const SIMBRIEF_ID_MAX_DIGITS = 10

/** The Pilot ID after a keypad key: digits only, up to the limit. */
export function applySimbriefIdKey(id: string, key: string): string {
  if (!/^\d$/.test(key) || id.length >= SIMBRIEF_ID_MAX_DIGITS) return id
  return id + key
}

/** The Pilot ID is as long as it may be: the digit keys are greyed out. */
export function isSimbriefIdFull(id: string): boolean {
  return id.length >= SIMBRIEF_ID_MAX_DIGITS
}
