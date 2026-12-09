package dev.andrex.chronos.event.adapter.in.rest;

import dev.andrex.chronos.event.domain.Event;
import dev.andrex.chronos.event.domain.enums.EventSource;
import dev.andrex.chronos.event.domain.enums.EventType;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record EventResponse(
    UUID id,
    String title,
    EventType type,
    Instant start,
    Instant end,
    EventSource source,
    List<LinkDto> links) {

  static EventResponse from(Event event) {
    return new EventResponse(
        event.id(),
        event.title(),
        event.type(),
        event.start(),
        event.end(),
        event.source(),
        event.links().stream().map(LinkDto::from).toList());
  }
}
