package dev.andrex.chronos.task.adapter.out.linear;

import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Initiative;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Issue;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Nodes;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Project;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Ref;
import dev.andrex.chronos.task.domain.Link;
import dev.andrex.chronos.task.domain.TaskItem;
import dev.andrex.chronos.task.domain.TaskLabel;
import dev.andrex.chronos.task.domain.enums.LinkKind;
import dev.andrex.chronos.task.domain.enums.LinkProvider;
import dev.andrex.chronos.task.domain.enums.TaskStatusCategory;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Turns Linear nodes into task items: issues, then projects, then initiatives. Closed nodes are
 * dropped before any sum. Absent nested nodes read as empty or null; invalid values throw.
 */
final class LinearItemAssembler {

  private LinearItemAssembler() {}

  static List<TaskItem> assemble(
      List<Issue> issues, List<Project> projects, List<Initiative> initiatives) {
    Map<Issue, TaskStatusCategory> openIssues = new LinkedHashMap<>();
    for (Issue issue : issues) {
      TaskStatusCategory category =
          LinearStatusMapper.issueCategory(issue.state().type(), issue.state().name());
      if (isOpen(category)) {
        openIssues.put(issue, category);
      }
    }
    Map<String, Double> projectEffort = new HashMap<>();
    Map<String, Double> initiativeEffort = new HashMap<>();
    for (Issue issue : openIssues.keySet()) {
      if (issue.project() == null) {
        continue;
      }
      double estimate = issue.estimate() == null ? 0 : issue.estimate();
      projectEffort.merge(issue.project().id(), estimate, Double::sum);
      for (Ref initiative : nodes(issue.project().initiatives())) {
        initiativeEffort.merge(initiative.id(), estimate, Double::sum);
      }
    }

    List<TaskItem> items = new ArrayList<>();
    openIssues.forEach((issue, category) -> items.add(issueItem(issue, category)));
    for (Project project : projects) {
      TaskStatusCategory category = LinearStatusMapper.projectCategory(project.status().type());
      if (isOpen(category)) {
        items.add(projectItem(project, category, projectEffort.getOrDefault(project.id(), 0.0)));
      }
    }
    for (Initiative initiative : initiatives) {
      TaskStatusCategory category = LinearStatusMapper.initiativeCategory(initiative.status());
      if (isOpen(category)) {
        items.add(
            initiativeItem(
                initiative, category, initiativeEffort.getOrDefault(initiative.id(), 0.0)));
      }
    }
    return items;
  }

  /**
   * Maps looked-up nodes one by one, closed ones included. Effort is not summed because the issues
   * of a project are not loaded, so project and initiative estimates are null.
   */
  static List<TaskItem> assembleFound(
      List<Issue> issues, List<Project> projects, List<Initiative> initiatives) {
    List<TaskItem> items = new ArrayList<>();
    for (Issue issue : issues) {
      items.add(
          issueItem(
              issue, LinearStatusMapper.issueCategory(issue.state().type(), issue.state().name())));
    }
    for (Project project : projects) {
      items.add(
          projectItem(project, LinearStatusMapper.projectCategory(project.status().type()), null));
    }
    for (Initiative initiative : initiatives) {
      items.add(
          initiativeItem(
              initiative, LinearStatusMapper.initiativeCategory(initiative.status()), null));
    }
    return items;
  }

  private static TaskItem issueItem(Issue issue, TaskStatusCategory category) {
    return new TaskItem(
        new Link(LinkProvider.LINEAR, LinkKind.ISSUE, issue.id()),
        issue.title(),
        issue.url(),
        issue.state().name(),
        category,
        LinearStatusMapper.priority(issue.priority()),
        date(issue.dueDate()),
        issue.estimate(),
        issue.assignee() == null ? null : issue.assignee().name(),
        issue.project() == null ? null : issue.project().name(),
        labels(issue.labels()),
        issue.project() == null ? List.of() : names(issue.project().initiatives()));
  }

  private static TaskItem projectItem(Project project, TaskStatusCategory category, Double effort) {
    return new TaskItem(
        new Link(LinkProvider.LINEAR, LinkKind.PROJECT, project.id()),
        project.name(),
        project.url(),
        project.status().name(),
        category,
        LinearStatusMapper.priority(project.priority()),
        date(project.targetDate()),
        effort,
        null,
        null,
        labels(project.labels()),
        names(project.initiatives()));
  }

  private static TaskItem initiativeItem(
      Initiative initiative, TaskStatusCategory category, Double effort) {
    return new TaskItem(
        new Link(LinkProvider.LINEAR, LinkKind.INITIATIVE, initiative.id()),
        initiative.name(),
        initiative.url(),
        initiative.status(),
        category,
        LinearStatusMapper.priority(null),
        date(initiative.targetDate()),
        effort,
        null,
        null,
        List.of(),
        List.of());
  }

  private static boolean isOpen(TaskStatusCategory category) {
    return category != TaskStatusCategory.DONE && category != TaskStatusCategory.CANCELED;
  }

  private static LocalDate date(String iso) {
    return iso == null ? null : LocalDate.parse(iso);
  }

  private static <T> List<T> nodes(Nodes<T> connection) {
    return connection == null || connection.nodes() == null ? List.of() : connection.nodes();
  }

  private static List<TaskLabel> labels(Nodes<Ref> connection) {
    return nodes(connection).stream()
        .map(label -> new TaskLabel(label.id(), label.name()))
        .toList();
  }

  private static List<String> names(Nodes<Ref> connection) {
    return nodes(connection).stream().map(Ref::name).toList();
  }
}
