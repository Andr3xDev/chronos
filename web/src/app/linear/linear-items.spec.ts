import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { LinearApi } from './linear-api';
import { LinearItemsResponse } from './linear-item.model';
import { LinearItems } from './linear-items';

const RESPONSE: LinearItemsResponse = { items: [], truncated: true };

describe('LinearItems', () => {
  let requests: { refresh: boolean; response: Subject<LinearItemsResponse> }[];
  let service: LinearItems;

  /** The resource starts and settles its requests in effects and microtasks. */
  const settle = async () => {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  };
  const respond = async (index: number) => {
    requests[index].response.next(RESPONSE);
    requests[index].response.complete();
    await settle();
  };
  const fail = async (index: number, status: number, error?: unknown) => {
    requests[index].response.error(new HttpErrorResponse({ status, error }));
    await settle();
  };

  beforeEach(async () => {
    requests = [];
    TestBed.configureTestingModule({
      providers: [
        {
          provide: LinearApi,
          useValue: {
            items: (refresh: boolean) => {
              const response = new Subject<LinearItemsResponse>();
              requests.push({ refresh, response });
              return response;
            },
          },
        },
      ],
    });
    service = TestBed.inject(LinearItems);
    await settle();
  });

  it('is idle and requests nothing until the first fetch', async () => {
    expect(service.status()).toBe('IDLE');
    expect(requests).toHaveLength(0);
  });

  it('is loading on the first fetch, then ready with the response', async () => {
    service.fetch();
    await settle();
    expect(service.status()).toBe('LOADING');

    await respond(0);
    expect(service.status()).toBe('READY');
    expect(service.truncated()).toBe(true);
    expect(service.hasLoaded()).toBe(true);
  });

  it('never goes back to loading on a later fetch', async () => {
    service.fetch();
    await settle();
    await respond(0);

    service.fetch();
    await settle();
    expect(requests).toHaveLength(2);
    expect(service.status()).toBe('READY');
  });

  it('keeps the list and flags a failed refetch after a success', async () => {
    service.fetch();
    await settle();
    await respond(0);
    service.fetch();
    await settle();
    await fail(1, 502);

    expect(service.status()).toBe('READY');
    expect(service.refetchFailed()).toBe(true);
    expect(service.hasLoaded()).toBe(true);
  });

  it('is an error when the first load fails with anything but 409', async () => {
    service.fetch();
    await settle();
    await fail(0, 502);

    expect(service.status()).toBe('ERROR');
    expect(service.hasLoaded()).toBe(false);
  });

  it('tells a Linear failure (502 with the API problem document) from an unreachable API', async () => {
    service.fetch();
    await settle();
    await fail(0, 502, { status: 502, title: 'Linear is unavailable' });
    expect(service.apiUnreachable()).toBe(false);

    service.fetch();
    await settle();
    await fail(1, 502, '<html>Bad Gateway</html>');
    expect(service.apiUnreachable()).toBe(true);

    service.fetch();
    await settle();
    await fail(2, 0);
    expect(service.apiUnreachable()).toBe(true);
  });

  it('does not call an API 500 with a problem document or a 409 unreachable', async () => {
    service.fetch();
    await settle();
    await fail(0, 500, { status: 500, title: 'Internal error' });
    expect(service.apiUnreachable()).toBe(false);

    service.fetch();
    await settle();
    await fail(1, 409, { status: 409, title: 'Linear is not connected' });
    expect(service.apiUnreachable()).toBe(false);
  });

  it('is disconnected on a 409 without data, and a 409 later resets hasLoaded', async () => {
    service.fetch();
    await settle();
    await fail(0, 409);
    expect(service.status()).toBe('DISCONNECTED');

    service.fetch();
    await settle();
    await respond(1);
    expect(service.hasLoaded()).toBe(true);

    service.fetch();
    await settle();
    await fail(2, 409);
    expect(service.status()).toBe('DISCONNECTED');
    expect(service.hasLoaded()).toBe(false);
  });

  it('bypasses the API cache only for the refresh request', async () => {
    service.refresh();
    await settle();
    await respond(0);
    service.fetch();
    await settle();

    expect(requests.map((request) => request.refresh)).toEqual([true, false]);
  });

  it('runs a refresh that arrives while loading once that load ends, and only once', async () => {
    service.fetch();
    await settle();
    service.refresh();
    await respond(0);
    await respond(1);
    service.fetch();
    await settle();

    expect(requests.map((request) => request.refresh)).toEqual([false, true, false]);
  });
});
