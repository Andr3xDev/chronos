package dev.andrex.chronos.event.application;

import dev.andrex.chronos.event.domain.Event;
import dev.andrex.chronos.shared.domain.Require;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class FindEventsInRangeUseCase {

  private final EventRepository events;

  public FindEventsInRangeUseCase(EventRepository events) {
    this.events = events;
  }

  public List<Event> execute(Instant from, Instant to) {
    Require.that(from.isBefore(to), "from must be before to");
    return events.findOverlapping(from, to);
  }
}
