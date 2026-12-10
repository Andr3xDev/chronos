package dev.andrex.chronos.event.adapter.in.rest;

import dev.andrex.chronos.event.application.CreateEventUseCase;
import dev.andrex.chronos.event.application.DeleteEventUseCase;
import dev.andrex.chronos.event.application.FindEventsInRangeUseCase;
import dev.andrex.chronos.event.application.FindFreeSlotUseCase;
import dev.andrex.chronos.event.application.ReplaceEventUseCase;
import jakarta.validation.Valid;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/events")
public class EventController {

  // A String because annotation attributes must be compile-time constants of the parameter's text.
  private static final String DEFAULT_DURATION_MINUTES = "60";

  private final FindEventsInRangeUseCase findEventsInRange;
  private final FindFreeSlotUseCase findFreeSlot;
  private final CreateEventUseCase createEvent;
  private final ReplaceEventUseCase replaceEvent;
  private final DeleteEventUseCase deleteEvent;

  public EventController(
      FindEventsInRangeUseCase findEventsInRange,
      FindFreeSlotUseCase findFreeSlot,
      CreateEventUseCase createEvent,
      ReplaceEventUseCase replaceEvent,
      DeleteEventUseCase deleteEvent) {
    this.findEventsInRange = findEventsInRange;
    this.findFreeSlot = findFreeSlot;
    this.createEvent = createEvent;
    this.replaceEvent = replaceEvent;
    this.deleteEvent = deleteEvent;
  }

  @GetMapping
  List<EventResponse> findInRange(@RequestParam Instant from, @RequestParam Instant to) {
    return findEventsInRange.execute(from, to).stream().map(EventResponse::from).toList();
  }

  @GetMapping("/free-slot")
  ResponseEntity<FreeSlotResponse> findFreeSlot(
      @RequestParam(defaultValue = DEFAULT_DURATION_MINUTES) int durationMinutes) {
    return findFreeSlot
        .execute(Duration.ofMinutes(durationMinutes))
        .map(slot -> ResponseEntity.ok(FreeSlotResponse.from(slot)))
        .orElseGet(() -> ResponseEntity.noContent().build());
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  EventResponse create(@Valid @RequestBody CreateEventRequest request) {
    return EventResponse.from(createEvent.execute(request.id(), request.toDetails()));
  }

  @PutMapping("/{id}")
  EventResponse replace(@PathVariable UUID id, @Valid @RequestBody ReplaceEventRequest request) {
    return EventResponse.from(replaceEvent.execute(id, request.toDetails()));
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void delete(@PathVariable UUID id) {
    deleteEvent.execute(id);
  }
}
