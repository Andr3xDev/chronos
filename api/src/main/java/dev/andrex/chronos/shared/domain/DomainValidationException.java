package dev.andrex.chronos.shared.domain;

/** A domain rule was broken. Callers map this type to a client error. */
public class DomainValidationException extends RuntimeException {

  public DomainValidationException(String message) {
    super(message);
  }
}
