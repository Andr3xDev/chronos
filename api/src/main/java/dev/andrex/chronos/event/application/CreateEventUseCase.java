package dev.andrex.chronos.event.application;

import dev.andrex.chronos.event.domain.Event;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class CreateEventUseCase {

  private final EventRepository events;

  public CreateEventUseCase(EventRepository events) {
    this.events = events;
  }

  public Event execute(UUID id, EventDetails details) {
    Event event =
        Event.create(
            id, details.title(), details.type(), details.start(), details.end(), details.links());
    events.insert(event);
    return event;
  }
}
