package dev.andrex.chronos.settings.domain;

import dev.andrex.chronos.settings.domain.enums.BlockColor;
import dev.andrex.chronos.shared.domain.Require;

/** {@code customName} is null unless the user renamed the type. */
public record EventTypeStyle(BlockColor color, String customName) {

  public EventTypeStyle {
    Require.notNull(color, "event type color");
    Require.that(customName == null || !customName.isBlank(), "custom name must not be blank");
  }
}
