package dev.andrex.chronos.task.adapter.in.rest;

import dev.andrex.chronos.task.domain.TaskItem;
import dev.andrex.chronos.task.domain.enums.TaskPriority;
import dev.andrex.chronos.task.domain.enums.TaskStatusCategory;
import java.time.LocalDate;
import java.util.List;

public record TaskItemResponse(
    LinkResponse link,
    String title,
    String url,
    String statusName,
    TaskStatusCategory statusCategory,
    TaskPriority priority,
    LocalDate dueDate,
    Double estimate,
    String assignee,
    String project,
    List<LabelResponse> labels,
    List<String> initiatives) {

  static TaskItemResponse from(TaskItem item) {
    return new TaskItemResponse(
        LinkResponse.from(item.link()),
        item.title(),
        item.url(),
        item.statusName(),
        item.statusCategory(),
        item.priority(),
        item.dueDate(),
        item.estimate(),
        item.assignee(),
        item.project(),
        item.labels().stream().map(LabelResponse::from).toList(),
        item.initiatives());
  }
}
