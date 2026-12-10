package dev.andrex.chronos.event.application;

import dev.andrex.chronos.event.domain.FreeSlot;
import dev.andrex.chronos.event.domain.FreeSlotFinder;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import org.springframework.stereotype.Service;

@Service
public class FindFreeSlotUseCase {

  private final EventRepository events;
  private final Clock clock;

  public FindFreeSlotUseCase(EventRepository events, Clock clock) {
    this.events = events;
    this.clock = clock;
  }

  public Optional<FreeSlot> execute(Duration length) {
    FreeSlotFinder.requireValidLength(length);
    Instant now = clock.instant();
    return FreeSlotFinder.find(
        events.findOverlapping(now, FreeSlotFinder.searchEnd(now, length)), now, length);
  }
}
