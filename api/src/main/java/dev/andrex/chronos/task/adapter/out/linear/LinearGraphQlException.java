package dev.andrex.chronos.task.adapter.out.linear;

import dev.andrex.chronos.task.application.LinearUnavailableException;

/** Linear answered with non-authentication GraphQL errors; lets callers degrade selectively. */
class LinearGraphQlException extends LinearUnavailableException {}
