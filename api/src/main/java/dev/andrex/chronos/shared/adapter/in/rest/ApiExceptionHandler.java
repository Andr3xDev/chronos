package dev.andrex.chronos.shared.adapter.in.rest;

import dev.andrex.chronos.shared.application.ConflictException;
import dev.andrex.chronos.shared.application.NotFoundException;
import dev.andrex.chronos.shared.domain.DomainValidationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * Maps domain-side exceptions to problem details; Spring MVC exceptions come from the base class.
 */
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

  @ExceptionHandler(DomainValidationException.class)
  ProblemDetail handleDomainValidation(DomainValidationException exception) {
    return problem(HttpStatus.BAD_REQUEST, exception);
  }

  @ExceptionHandler(NotFoundException.class)
  ProblemDetail handleNotFound(NotFoundException exception) {
    return problem(HttpStatus.NOT_FOUND, exception);
  }

  @ExceptionHandler(ConflictException.class)
  ProblemDetail handleConflict(ConflictException exception) {
    return problem(HttpStatus.CONFLICT, exception);
  }

  private static ProblemDetail problem(HttpStatus status, RuntimeException exception) {
    return ProblemDetail.forStatusAndDetail(status, exception.getMessage());
  }
}
