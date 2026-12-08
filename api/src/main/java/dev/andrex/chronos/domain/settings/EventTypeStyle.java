package dev.andrex.chronos.domain.settings;

import dev.andrex.chronos.domain.Require;
import dev.andrex.chronos.domain.enums.BlockColor;

/** {@code customName} is null unless the user renamed the type. */
public record EventTypeStyle(BlockColor color, String customName) {

  public EventTypeStyle {
    Require.notNull(color, "event type color");
    Require.that(customName == null || !customName.isBlank(), "custom name must not be blank");
  }
}
