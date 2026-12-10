package dev.andrex.chronos.event.adapter.in.rest;

import dev.andrex.chronos.event.domain.FreeSlot;
import java.time.Instant;

public record FreeSlotResponse(Instant start, Instant end) {

  static FreeSlotResponse from(FreeSlot slot) {
    return new FreeSlotResponse(slot.start(), slot.end());
  }
}
