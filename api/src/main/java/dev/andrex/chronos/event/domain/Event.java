package dev.andrex.chronos.event.domain;

import dev.andrex.chronos.event.domain.enums.EventSource;
import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.shared.domain.Require;
import dev.andrex.chronos.task.domain.Link;
import java.time.Instant;
import java.time.ZoneId;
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

  /**
   * Load path: checks structure only, not the same-day rule. That rule needs a zone and must not
   * reject stored events after the user changes time zone, so only {@link #create} and {@link
   * #edit} apply it.
   */
  public Event {
    Require.notNull(id, "id");
    Require.notBlank(title, "title");
    Require.notNull(type, "type");
    Require.notNull(start, "start");
    Require.notNull(end, "end");
    Require.notNull(source, "source");
    Require.that(isWholeMinute(start), "start must be a whole minute");
    Require.that(isWholeMinute(end), "end must be a whole minute");
    Require.that(end.isAfter(start), "end must be after start");
    links = List.copyOf(Require.notNull(links, "links"));
    Require.that(new HashSet<>(links).size() == links.size(), "links must not repeat");
  }

  public static Event create(
      UUID id,
      String title,
      EventType type,
      Instant start,
      Instant end,
      List<Link> links,
      ZoneId zone) {
    return build(id, title, type, start, end, EventSource.CHRONOS, links, zone);
  }

  /** Replaces everything but id and source; the zone is required so the same-day rule applies. */
  public Event edit(
      String title, EventType type, Instant start, Instant end, List<Link> links, ZoneId zone) {
    return build(id, title, type, start, end, source, links, zone);
  }

  // The constructor runs first, so a null start fails there before the zone is applied to it.
  private static Event build(
      UUID id,
      String title,
      EventType type,
      Instant start,
      Instant end,
      EventSource source,
      List<Link> links,
      ZoneId zone) {
    Require.notNull(zone, "zone");
    Event event = new Event(id, title, type, start, end, source, links);
    Instant nextLocalMidnight =
        start.atZone(zone).toLocalDate().plusDays(1).atStartOfDay(zone).toInstant();
    Require.that(!end.isAfter(nextLocalMidnight), "event must end on the day it starts");
    return event;
  }

  private static boolean isWholeMinute(Instant instant) {
    return instant.equals(instant.truncatedTo(ChronoUnit.MINUTES));
  }
}
