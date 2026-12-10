package dev.andrex.chronos.task.application;

import org.springframework.stereotype.Service;

@Service
public class CheckLinearConnectionUseCase {

  private final TaskProviderConnection connection;

  public CheckLinearConnectionUseCase(TaskProviderConnection connection) {
    this.connection = connection;
  }

  public ConnectionStatus execute() {
    return connection.check();
  }
}
