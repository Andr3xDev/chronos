/**
 * One in-flight request at a time per document: `desired` is what the user wants, `confirmed` what
 * the server last stored, `inFlight` what is being sent. A burst of changes collapses into one
 * follow-up carrying the latest `desired`. Pure and generic; equality is the caller's.
 */
export interface SaveSlot<T> {
  readonly confirmed: T;
  readonly desired: T;
  readonly inFlight: T | null;
}

/** Creates the slot on the first change, otherwise only updates `desired`. */
export const queueChange = <T>(
  slot: SaveSlot<T> | undefined,
  confirmed: T,
  desired: T,
): SaveSlot<T> => (slot ? { ...slot, desired } : { confirmed, desired, inFlight: null });

/** `null` while a request is in flight or when `desired` already is what the server has. */
export const nextToSend = <T>(slot: SaveSlot<T>, same: (a: T, b: T) => boolean): T | null =>
  slot.inFlight !== null || same(slot.desired, slot.confirmed) ? null : slot.desired;

export const markSent = <T>(slot: SaveSlot<T>, sent: T): SaveSlot<T> => ({
  ...slot,
  inFlight: sent,
});

export const onSaved = <T>(slot: SaveSlot<T>, saved: T): SaveSlot<T> => ({
  ...slot,
  confirmed: saved,
  inFlight: null,
});

/** Drops `desired` back to what the server has, so changes made after the failed one go with it. */
export const onFailed = <T>(slot: SaveSlot<T>): SaveSlot<T> => ({
  ...slot,
  desired: slot.confirmed,
  inFlight: null,
});
