package dev.andrex.chronos.event.adapter.out.mongo;

import dev.andrex.chronos.event.domain.Event;
import dev.andrex.chronos.event.domain.enums.EventSource;
import dev.andrex.chronos.event.domain.enums.EventType;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("events")
record EventDocument(
    @Id UUID id,
    String title,
    EventType type,
    Instant start,
    Instant end,
    EventSource source,
    List<LinkDocument> links) {

  static EventDocument from(Event event) {
    return new EventDocument(
        event.id(),
        event.title(),
        event.type(),
        event.start(),
        event.end(),
        event.source(),
        event.links().stream().map(LinkDocument::from).toList());
  }

  Event toEvent() {
    return new Event(
        id, title, type, start, end, source, links.stream().map(LinkDocument::toLink).toList());
  }
}
