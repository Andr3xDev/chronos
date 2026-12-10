package dev.andrex.chronos.task.adapter.out.linear;

import java.util.List;
import java.util.Map;

record GraphQlResponse<T>(T data, List<Error> errors) {

  record Error(String message, Map<String, Object> extensions) {}
}
