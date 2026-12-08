package dev.andrex.chronos.task.domain;

import dev.andrex.chronos.shared.domain.Require;
import dev.andrex.chronos.task.domain.enums.TaskPriority;
import dev.andrex.chronos.task.domain.enums.TaskStatusCategory;
import java.time.LocalDate;
import java.util.List;

/**
 * Read-only view of a Linear issue, project or initiative. {@code dueDate}, {@code estimate},
 * {@code assignee} and {@code project} are null when absent; the lists are never null.
 */
public record TaskItem(
    Link link,
    String title,
    String url,
    String statusName,
    TaskStatusCategory statusCategory,
    TaskPriority priority,
    LocalDate dueDate,
    Double estimate,
    String assignee,
    String project,
    List<TaskLabel> labels,
    List<String> initiatives) {

  public TaskItem {
    Require.notNull(link, "link");
    Require.notBlank(title, "title");
    Require.notNull(url, "url");
    Require.notNull(statusName, "statusName");
    Require.notNull(statusCategory, "statusCategory");
    Require.notNull(priority, "priority");
    Require.that(estimate == null || estimate >= 0, "estimate must not be negative");
    labels = List.copyOf(Require.notNull(labels, "labels"));
    initiatives = List.copyOf(Require.notNull(initiatives, "initiatives"));
  }
}
