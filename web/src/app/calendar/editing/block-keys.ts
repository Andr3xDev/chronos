import { MAX_EVENT_MS, TimedEvent } from './event-times';

const STEP_MINUTES = 15;
const MS_PER_MINUTE = 60_000;
const MIN_EVENT_MS = STEP_MINUTES * MS_PER_MINUTE;
const MS_PER_DAY = MAX_EVENT_MS;

export type BlockCommand =
  | { readonly type: 'OPEN' }
  | { readonly type: 'DELETE' }
  | { readonly type: 'MOVE_MINUTES'; readonly minutes: number }
  | { readonly type: 'RESIZE_MINUTES'; readonly minutes: number }
  | { readonly type: 'MOVE_DAYS'; readonly days: number };

export interface BlockKeyInput {
  readonly key: string;
  readonly shiftKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
}

/** `null` for any key, or modifier combination, the block does not use. */
export function mapBlockKey(input: BlockKeyInput): BlockCommand | null {
  if (input.ctrlKey || input.metaKey || input.altKey) return null;
  switch (input.key) {
    case 'Enter':
      return { type: 'OPEN' };
    case 'Delete':
    case 'Backspace':
      return { type: 'DELETE' };
    case 'ArrowUp':
    case 'ArrowDown': {
      const minutes = input.key === 'ArrowUp' ? -STEP_MINUTES : STEP_MINUTES;
      return { type: input.shiftKey ? 'RESIZE_MINUTES' : 'MOVE_MINUTES', minutes };
    }
    case 'ArrowLeft':
    case 'ArrowRight':
      return input.shiftKey
        ? null
        : { type: 'MOVE_DAYS', days: input.key === 'ArrowLeft' ? -1 : 1 };
    default:
      return null;
  }
}

/** The new times a time command gives, or `null` when it changes nothing (or is not a time command). */
export function applyBlockCommand(
  event: TimedEvent,
  command: BlockCommand,
): { startMs: number; endMs: number } | null {
  const startMs = Date.parse(event.start);
  const endMs = Date.parse(event.end);
  switch (command.type) {
    case 'MOVE_MINUTES':
      return {
        startMs: startMs + command.minutes * MS_PER_MINUTE,
        endMs: endMs + command.minutes * MS_PER_MINUTE,
      };
    case 'MOVE_DAYS':
      return {
        startMs: startMs + command.days * MS_PER_DAY,
        endMs: endMs + command.days * MS_PER_DAY,
      };
    case 'RESIZE_MINUTES': {
      const resized = Math.min(
        Math.max(endMs + command.minutes * MS_PER_MINUTE, startMs + MIN_EVENT_MS),
        startMs + MAX_EVENT_MS,
      );
      return resized === endMs ? null : { startMs, endMs: resized };
    }
    default:
      return null;
  }
}
