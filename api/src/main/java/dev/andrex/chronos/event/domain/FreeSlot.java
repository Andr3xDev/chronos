package dev.andrex.chronos.event.domain;

import java.time.Instant;

public record FreeSlot(Instant start, Instant end) {}
