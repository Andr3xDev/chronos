package dev.andrex.chronos.shared.domain;

/** A domain rule was broken. */
public class DomainValidationException extends RuntimeException {

  public DomainValidationException(String message) {
    super(message);
  }
}
