package dev.andrex.chronos.event.domain;

import dev.andrex.chronos.event.domain.enums.EventSource;
import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.shared.domain.Require;
import dev.andrex.chronos.task.domain.Link;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashSet;
import java.util.List;
import java.util.UUID;

public record Event(
    UUID id,
    String title,
    EventType type,
    Instant start,
    Instant end,
    EventSource source,
    List<Link> links) {

  public static final Duration MAX_DURATION = Duration.ofHours(24);
  public static final int MAX_TITLE_LENGTH = 200;
  public static final int MAX_LINKS = 50;

  /**
   * Checks every structural rule, including the 24 hour limit and the field caps. Needs no time
   * zone, so it also guards the load path.
   */
  public Event {
    Require.notNull(id, "id");
    Require.notBlank(title, "title");
    Require.that(
        title.length() <= MAX_TITLE_LENGTH,
        "title must be at most " + MAX_TITLE_LENGTH + " characters");
    Require.notNull(type, "type");
    Require.notNull(start, "start");
    Require.notNull(end, "end");
    Require.notNull(source, "source");
    Require.that(isWholeMinute(start), "start must be a whole minute");
    Require.that(isWholeMinute(end), "end must be a whole minute");
    Require.that(end.isAfter(start), "end must be after start");
    Require.that(
        Duration.between(start, end).compareTo(MAX_DURATION) <= 0,
        "event must last at most 24 hours");
    links = List.copyOf(Require.notNull(links, "links"));
    Require.that(links.size() <= MAX_LINKS, "links must be at most " + MAX_LINKS);
    Require.that(new HashSet<>(links).size() == links.size(), "links must not repeat");
  }

  public static Event create(
      UUID id, String title, EventType type, Instant start, Instant end, List<Link> links) {
    return new Event(id, title, type, start, end, EventSource.CHRONOS, links);
  }

  /** Replaces everything but id and source. */
  public Event edit(String title, EventType type, Instant start, Instant end, List<Link> links) {
    return new Event(id, title, type, start, end, source, links);
  }

  private static boolean isWholeMinute(Instant instant) {
    return instant.equals(instant.truncatedTo(ChronoUnit.MINUTES));
  }
}
