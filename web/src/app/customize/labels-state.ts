import { HttpErrorResponse } from '@angular/common/http';

const HTTP_CONFLICT = 409;

export type LabelsState = 'LOADING' | 'NOT_CONNECTED' | 'ERROR' | 'EMPTY' | 'READY';

/** 409 is "Linear not connected", any other failure is the error state (same rule as the panel). */
export const labelsState = (
  isLoading: boolean,
  error: Error | undefined,
  labels: readonly unknown[] | undefined,
): LabelsState => {
  if (isLoading) return 'LOADING';
  if (error) {
    // The resource wraps an error that is not an Error instance, and the HTTP one is not.
    const failure = error.cause ?? error;
    return failure instanceof HttpErrorResponse && failure.status === HTTP_CONFLICT
      ? 'NOT_CONNECTED'
      : 'ERROR';
  }
  return labels?.length === 0 ? 'EMPTY' : 'READY';
};
