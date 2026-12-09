package dev.andrex.chronos.event.application;

import dev.andrex.chronos.event.domain.Event;
import dev.andrex.chronos.shared.application.NotFoundException;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class ReplaceEventUseCase {

  private final EventRepository events;

  public ReplaceEventUseCase(EventRepository events) {
    this.events = events;
  }

  /**
   * Read then write, not atomic: a delete between the two would bring the event back. Accepted for
   * a single local user.
   */
  public Event execute(UUID id, EventDetails details) {
    Event edited =
        events
            .findById(id)
            .orElseThrow(() -> new NotFoundException("Event " + id + " not found"))
            .edit(details.title(), details.type(), details.start(), details.end(), details.links());
    events.save(edited);
    return edited;
  }
}
