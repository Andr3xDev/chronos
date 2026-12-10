package dev.andrex.chronos.settings.domain.enums;

import dev.andrex.chronos.shared.domain.DomainValidationException;

/** Palette for event, linked and label blocks, identified by its client design token. */
public enum BlockColor {
  ACCENT("accent", false),
  ACCENT_SECONDARY("accent-secondary", true),
  INFO("info", false),
  SUCCESS("success", false),
  WARNING("warning", false),
  DANGER("danger", false),
  CATEGORY_YELLOW("category-yellow", true),
  CATEGORY_PURPLE("category-purple", true),
  CATEGORY_PINK("category-pink", true),
  NEUTRAL("neutral", true);

  private final String token;
  private final boolean allowedOnLabels;

  BlockColor(String token, boolean allowedOnLabels) {
    this.token = token;
    this.allowedOnLabels = allowedOnLabels;
  }

  public String token() {
    return token;
  }

  public boolean allowedOnLabels() {
    return allowedOnLabels;
  }

  public static BlockColor fromToken(String token) {
    for (BlockColor color : values()) {
      if (color.token.equals(token)) {
        return color;
      }
    }
    throw new DomainValidationException("unknown block color: " + token);
  }
}
