package dev.andrex.chronos.task.adapter.in.rest;

import dev.andrex.chronos.task.application.CheckLinearConnectionUseCase;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/linear/connection")
public class LinearConnectionController {

  private final CheckLinearConnectionUseCase checkConnection;

  public LinearConnectionController(CheckLinearConnectionUseCase checkConnection) {
    this.checkConnection = checkConnection;
  }

  @GetMapping
  ConnectionResponse status() {
    return new ConnectionResponse(checkConnection.execute());
  }
}
