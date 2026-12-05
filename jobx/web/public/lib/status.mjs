// Three-state application checkbox. 0 = not booked (grey), 1 = booked (blue, every job added from Search), 2 = applied (green).
// Each click moves to the next state; after "applied" it returns to "not selected".
export const STATUS = { NONE: 0, SELECTED: 1, APPLIED: 2 };
export const STATUS_LABEL = { 0: "Not booked", 1: "Booked", 2: "Applied" };

export function nextStatus(current) {
  const c = Number(current);
  if (![0, 1, 2].includes(c)) throw new Error(`invalid status ${current}`);
  return (c + 1) % 3;
}

/** True when `to` is the only valid next state of `from` (the database enforces the same rule). */
export function isValidTransition(from, to) {
  return [0, 1, 2].includes(Number(from)) && Number(to) === nextStatus(from);
}
