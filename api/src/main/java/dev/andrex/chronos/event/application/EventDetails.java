package dev.andrex.chronos.event.application;

import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.task.domain.Link;
import java.time.Instant;
import java.util.List;

public record EventDetails(
    String title, EventType type, Instant start, Instant end, List<Link> links) {}
