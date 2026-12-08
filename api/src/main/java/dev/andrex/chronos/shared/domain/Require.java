package dev.andrex.chronos.shared.domain;

/** Argument checks that throw {@link DomainValidationException}. */
public final class Require {

  private Require() {}

  public static <T> T notNull(T value, String name) {
    that(value != null, name + " is required");
    return value;
  }

  public static String notBlank(String value, String name) {
    that(value != null && !value.isBlank(), name + " must not be blank");
    return value;
  }

  public static void that(boolean condition, String message) {
    if (!condition) {
      throw new DomainValidationException(message);
    }
  }
}
