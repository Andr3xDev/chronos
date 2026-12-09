package dev.andrex.chronos.shared.application;

/** The requested entity does not exist. */
public class NotFoundException extends RuntimeException {

  public NotFoundException(String message) {
    super(message);
  }
}
