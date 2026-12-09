package dev.andrex.chronos.shared.application;

/** The request clashes with the current state, for example a duplicate id. */
public class ConflictException extends RuntimeException {

  public ConflictException(String message) {
    super(message);
  }
}
