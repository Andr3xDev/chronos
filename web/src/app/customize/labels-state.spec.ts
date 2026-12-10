import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { labelsState } from './labels-state';

const http = (status: number) => new HttpErrorResponse({ status });

describe('labelsState', () => {
  it('is NOT_CONNECTED for a 409 wrapped in the resource error cause', () => {
    const wrapped = new Error('resource failed', { cause: http(HttpStatusCode.Conflict) });
    expect(labelsState(false, wrapped, undefined)).toBe('NOT_CONNECTED');
  });

  it('is NOT_CONNECTED for a raw 409', () => {
    expect(labelsState(false, http(HttpStatusCode.Conflict), undefined)).toBe('NOT_CONNECTED');
  });

  it('is ERROR for any other failure', () => {
    expect(labelsState(false, http(HttpStatusCode.InternalServerError), undefined)).toBe('ERROR');
  });

  it('is EMPTY without labels and READY with them', () => {
    expect(labelsState(false, undefined, [])).toBe('EMPTY');
    expect(labelsState(false, undefined, [{ id: 'l' }])).toBe('READY');
  });
});
