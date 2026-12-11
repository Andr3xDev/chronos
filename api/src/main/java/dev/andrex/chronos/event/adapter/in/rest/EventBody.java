package dev.andrex.chronos.event.adapter.in.rest;

import dev.andrex.chronos.event.application.EventDetails;
import dev.andrex.chronos.event.domain.enums.EventType;
import java.time.Instant;
import java.util.List;

/** The editable fields every event request carries. */
interface EventBody {

  String title();

  EventType type();

  Instant start();

  Instant end();

  List<LinkDto> links();

  default EventDetails toDetails() {
    return new EventDetails(
        title(), type(), start(), end(), links().stream().map(LinkDto::toLink).toList());
  }
}
