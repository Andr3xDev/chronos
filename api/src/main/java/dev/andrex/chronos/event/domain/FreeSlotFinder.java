package dev.andrex.chronos.event.domain;

import dev.andrex.chronos.shared.domain.Require;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * Finds the first slot that overlaps no event. Rounding works on the instant, which equals rounding
 * the local time only while the zone offset is a multiple of 15 minutes (America/Bogota, UTC-5).
 */
public final class FreeSlotFinder {

  public static final Duration STEP = Duration.ofMinutes(15);
  public static final Duration HORIZON = Duration.ofDays(14);
  public static final Duration MIN_LENGTH = Duration.ofMinutes(1);
  public static final Duration MAX_LENGTH = Event.MAX_DURATION;

  private FreeSlotFinder() {}

  public static void requireValidLength(Duration length) {
    Require.notNull(length, "length");
    Require.that(
        length.compareTo(MIN_LENGTH) >= 0 && length.compareTo(MAX_LENGTH) <= 0,
        "length must be between "
            + MIN_LENGTH.toMinutes()
            + " and "
            + MAX_LENGTH.toMinutes()
            + " minutes");
  }

  /** The latest end a candidate can have, so the caller reads only the events that can matter. */
  public static Instant searchEnd(Instant now, Duration length) {
    requireValidLength(length);
    return roundUp(now).plus(HORIZON).plus(length);
  }

  public static Optional<FreeSlot> find(List<Event> busy, Instant now, Duration length) {
    requireValidLength(length);
    Instant first = roundUp(now);
    Instant limit = first.plus(HORIZON);
    for (Instant start = first; start.isBefore(limit); start = start.plus(STEP)) {
      Instant end = start.plus(length);
      Instant candidateStart = start;
      boolean free =
          busy.stream().noneMatch(e -> e.start().isBefore(end) && e.end().isAfter(candidateStart));
      if (free) {
        return Optional.of(new FreeSlot(start, end));
      }
    }
    return Optional.empty();
  }

  private static Instant roundUp(Instant instant) {
    long stepSeconds = STEP.getSeconds();
    long seconds = instant.getEpochSecond() + (instant.getNano() > 0 ? 1 : 0);
    return Instant.ofEpochSecond(Math.ceilDiv(seconds, stepSeconds) * stepSeconds);
  }
}
