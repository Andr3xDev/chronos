/** Window focus and tab visibility both fire when the user comes back; one return fetches once. */
export const RETURN_DEDUPE_MS = 1000;

export const shouldRefetchOnReturn = (
  hidden: boolean,
  now: number,
  lastReturnAt: number | null,
): boolean => !hidden && (lastReturnAt === null || now - lastReturnAt >= RETURN_DEDUPE_MS);
