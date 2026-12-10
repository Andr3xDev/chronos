package dev.andrex.chronos.event.adapter.out.mongo;

import dev.andrex.chronos.event.application.EventRepository;
import dev.andrex.chronos.event.domain.Event;
import dev.andrex.chronos.shared.application.ConflictException;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Component;

@Component
class EventMongoAdapter implements EventRepository {

  private final EventMongoRepository repository;

  EventMongoAdapter(EventMongoRepository repository) {
    this.repository = repository;
  }

  @Override
  public List<Event> findOverlapping(Instant from, Instant to) {
    return repository.findByStartLessThanAndEndGreaterThanOrderByStartAscEndAsc(to, from).stream()
        .map(EventDocument::toEvent)
        .toList();
  }

  @Override
  public Optional<Event> findById(UUID id) {
    return repository.findById(id).map(EventDocument::toEvent);
  }

  @Override
  public void insert(Event event) {
    try {
      repository.insert(EventDocument.from(event));
    } catch (DuplicateKeyException exception) {
      throw new ConflictException("Event " + event.id() + " already exists");
    }
  }

  @Override
  public void save(Event event) {
    repository.save(EventDocument.from(event));
  }

  @Override
  public boolean deleteById(UUID id) {
    return repository.deleteEventById(id) > 0;
  }
}
