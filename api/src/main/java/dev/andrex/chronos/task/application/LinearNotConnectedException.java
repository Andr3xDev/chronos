package dev.andrex.chronos.task.application;

/** The Linear key is missing, blank or rejected. The message is fixed and never carries a cause. */
public class LinearNotConnectedException extends RuntimeException {

  public LinearNotConnectedException() {
    super("Linear is not connected");
  }
}
