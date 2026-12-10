package dev.andrex.chronos.task.adapter.in.rest;

import dev.andrex.chronos.task.application.OpenTaskItems;
import java.util.List;

public record TaskItemsResponse(List<TaskItemResponse> items, boolean truncated) {

  static TaskItemsResponse from(OpenTaskItems openItems) {
    return new TaskItemsResponse(
        openItems.items().stream().map(TaskItemResponse::from).toList(), openItems.truncated());
  }
}
