import { LiveAnnouncer } from '@angular/cdk/a11y';
import { TestBed } from '@angular/core/testing';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;
  const announce = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.useFakeTimers();
    announce.mockClear();
    TestBed.configureTestingModule({
      providers: [{ provide: LiveAnnouncer, useValue: { announce } }],
    });
    service = TestBed.inject(ToastService);
    service.markRegionReady();
  });

  afterEach(() => vi.useRealTimers());

  it('shows one toast at a time: a new one replaces the old one', () => {
    service.show({ title: 'First' });
    service.show({ title: 'Second' });
    expect(service.current()?.title).toBe('Second');
  });

  it('closes after its duration', () => {
    service.show({ title: 'Saved' });
    vi.advanceTimersByTime(4999);
    expect(service.current()).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(service.current()).toBeNull();
  });

  it('counts its time from when the region is on screen', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: LiveAnnouncer, useValue: { announce } }],
    });
    const early = TestBed.inject(ToastService);
    early.show({ title: 'Saved' });
    vi.advanceTimersByTime(60_000);
    expect(early.current()).not.toBeNull();

    early.markRegionReady();
    vi.advanceTimersByTime(4999);
    expect(early.current()).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(early.current()).toBeNull();
  });

  it('keeps a danger toast until it is dismissed', () => {
    service.show({ title: 'Failed', tone: 'danger' });
    vi.advanceTimersByTime(60_000);
    expect(service.current()).not.toBeNull();
  });

  it('stops the countdown while held and resumes with the time left', () => {
    service.show({ title: 'Saved' });
    vi.advanceTimersByTime(3000);
    service.hold('pointer', true);
    vi.advanceTimersByTime(60_000);
    expect(service.current()).not.toBeNull();

    service.hold('pointer', false);
    vi.advanceTimersByTime(1999);
    expect(service.current()).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(service.current()).toBeNull();
  });

  it('waits for every hold to end', () => {
    service.show({ title: 'Saved' });
    service.hold('pointer', true);
    service.hold('focus', true);
    service.hold('pointer', false);
    vi.advanceTimersByTime(60_000);
    expect(service.current()).not.toBeNull();
    service.hold('focus', false);
    vi.advanceTimersByTime(5000);
    expect(service.current()).toBeNull();
  });

  it('never leaves less than a moment after a long pause', () => {
    service.show({ title: 'Saved' });
    vi.advanceTimersByTime(4900);
    service.hold('focus', true);
    service.hold('focus', false);
    vi.advanceTimersByTime(499);
    expect(service.current()).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(service.current()).toBeNull();
  });

  it('runs the action once and closes', () => {
    const run = vi.fn();
    service.show({ title: 'Deleted', action: { label: 'Undo', run } });
    service.runAction();
    expect(run).toHaveBeenCalledOnce();
    expect(service.current()).toBeNull();
  });

  it('announces politely, and assertively for danger', () => {
    service.show({ title: 'Saved', description: 'In Work' });
    expect(announce).toHaveBeenLastCalledWith('Saved. In Work', 'polite');
    service.show({ title: 'Failed', tone: 'danger' });
    expect(announce).toHaveBeenLastCalledWith('Failed', 'assertive');
  });
});
