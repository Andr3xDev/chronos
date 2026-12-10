package dev.andrex.chronos.task.adapter.out.linear;

import dev.andrex.chronos.task.application.LinearUnavailableException;

/**
 * Linear answered with non-authentication GraphQL errors; lets callers degrade selectively. Carries
 * only the first error's {@code extensions.type} (or {@code code}), never Linear's message text.
 */
class LinearGraphQlException extends LinearUnavailableException {

  private final String errorType;

  LinearGraphQlException(String errorType) {
    this.errorType = errorType;
  }

  /** Null when Linear sent no type or code. */
  String errorType() {
    return errorType;
  }
}
