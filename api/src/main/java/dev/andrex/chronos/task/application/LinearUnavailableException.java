package dev.andrex.chronos.task.application;

/**
 * Linear could not be reached or failed for a reason other than rejecting the key. The message is
 * fixed and no cause is ever attached, so no request detail can reach logs or responses.
 */
public class LinearUnavailableException extends RuntimeException {

  public LinearUnavailableException() {
    super("Linear is unavailable");
  }
}
