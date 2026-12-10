package dev.andrex.chronos.event.adapter.out.mongo;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.mongodb.repository.MongoRepository;

interface EventMongoRepository extends MongoRepository<EventDocument, UUID> {

  List<EventDocument> findByStartLessThanAndEndGreaterThanOrderByStartAscEndAsc(
      Instant to, Instant from);

  // CrudRepository.deleteById returns void; the count says whether the event existed.
  long deleteEventById(UUID id);
}
