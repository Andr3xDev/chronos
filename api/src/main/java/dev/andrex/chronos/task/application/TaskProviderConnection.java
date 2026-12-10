package dev.andrex.chronos.task.application;

public interface TaskProviderConnection {

  /**
   * @throws LinearUnavailableException when the provider cannot be reached or fails for a reason
   *     other than rejecting the key
   */
  ConnectionStatus check();
}
