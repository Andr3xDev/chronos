package dev.andrex.chronos.task.adapter.in.rest;

import dev.andrex.chronos.task.application.LinearNotConnectedException;
import dev.andrex.chronos.task.application.LinearUnavailableException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Fixed texts only: nothing from Linear or the request reaches the response. */
@RestControllerAdvice
public class LinearExceptionHandler {

  @ExceptionHandler(LinearNotConnectedException.class)
  ProblemDetail handleNotConnected() {
    return problem(
        HttpStatus.CONFLICT,
        "Linear is not connected",
        "The Linear key is missing or was rejected.");
  }

  @ExceptionHandler(LinearUnavailableException.class)
  ProblemDetail handleUnavailable() {
    return problem(
        HttpStatus.BAD_GATEWAY, "Linear is unavailable", "Linear could not be reached or failed.");
  }

  private static ProblemDetail problem(HttpStatus status, String title, String detail) {
    ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
    problem.setTitle(title);
    return problem;
  }
}
