package dev.andrex.chronos.event.application;

import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.task.domain.Link;
import java.time.Instant;
import java.util.List;

/** The editable fields of an event, shared by create and replace. */
public record EventDetails(
    String title, EventType type, Instant start, Instant end, List<Link> links) {}
