package dev.andrex.chronos.event.application;

import dev.andrex.chronos.event.domain.Event;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EventRepository {

  /** Events with start before {@code to} and end after {@code from}, ordered by start then end. */
  List<Event> findOverlapping(Instant from, Instant to);

  Optional<Event> findById(UUID id);

  /** Stores a new event; throws {@code ConflictException} when the id already exists. */
  void insert(Event event);

  /** Replaces the stored event with the same id. */
  void save(Event event);

  /** Returns true when the event existed. */
  boolean deleteById(UUID id);
}
