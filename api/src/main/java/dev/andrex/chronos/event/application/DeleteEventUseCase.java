package dev.andrex.chronos.event.application;

import dev.andrex.chronos.shared.application.NotFoundException;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class DeleteEventUseCase {

  private final EventRepository events;

  public DeleteEventUseCase(EventRepository events) {
    this.events = events;
  }

  public void execute(UUID id) {
    if (!events.deleteById(id)) {
      throw new NotFoundException("Event " + id + " not found");
    }
  }
}
