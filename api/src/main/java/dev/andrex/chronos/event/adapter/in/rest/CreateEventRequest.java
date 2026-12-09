package dev.andrex.chronos.event.adapter.in.rest;

import dev.andrex.chronos.event.application.EventDetails;
import dev.andrex.chronos.event.domain.enums.EventType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record CreateEventRequest(
    @NotNull UUID id,
    @NotNull String title,
    @NotNull EventType type,
    @NotNull Instant start,
    @NotNull Instant end,
    @NotNull List<@NotNull @Valid LinkDto> links) {

  EventDetails toDetails() {
    return new EventDetails(title, type, start, end, links.stream().map(LinkDto::toLink).toList());
  }
}
