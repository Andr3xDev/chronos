package dev.andrex.chronos.settings.domain;

import dev.andrex.chronos.settings.domain.enums.BlockColor;
import dev.andrex.chronos.shared.domain.Require;

/** {@code customName} is null unless the user renamed the type. */
public record EventTypeStyle(BlockColor color, String customName) {

  public static final int MAX_CUSTOM_NAME_LENGTH = 40;

  public EventTypeStyle {
    Require.notNull(color, "event type color");
    Require.that(customName == null || !customName.isBlank(), "custom name must not be blank");
    Require.that(
        customName == null || customName.length() <= MAX_CUSTOM_NAME_LENGTH,
        "custom name must be at most " + MAX_CUSTOM_NAME_LENGTH + " characters");
  }
}
