package dev.andrex.chronos.task.adapter.out.linear;

import static org.assertj.core.api.Assertions.assertThat;

import dev.andrex.chronos.task.domain.enums.TaskStatusCategory;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class LinearStatusMapperTests {

  @ParameterizedTest(name = "{0} / {1} -> {2}")
  @CsvSource({
    "started, In Progress, IN_PROGRESS",
    "started, Code REVIEW, IN_REVIEW",
    "started, In-Review, IN_REVIEW",
    "started, En Revisión, IN_REVIEW",
    "started, En REVISIÓN, IN_REVIEW",
    "started, Design Preview, IN_PROGRESS",
    "unstarted, Needs review, TODO",
    "triage, Triage, BACKLOG",
    "backlog, Backlog, BACKLOG",
    "completed, Done, DONE",
    "canceled, Canceled, CANCELED",
    "duplicate, Duplicate, CANCELED",
    "mystery, Whatever, BACKLOG"
  })
  void mapsIssueStates(String type, String name, TaskStatusCategory expected) {
    assertThat(LinearStatusMapper.issueCategory(type, name)).isEqualTo(expected);
  }

  @ParameterizedTest(name = "{0} {1} -> {2}")
  @CsvSource({
    "project, planned, TODO",
    "project, started, IN_PROGRESS",
    "project, paused, IN_PROGRESS",
    "project, completed, DONE",
    "project, canceled, CANCELED",
    "project, mystery, BACKLOG",
    "initiative, Planned, TODO",
    "initiative, Active, IN_PROGRESS",
    "initiative, Completed, DONE",
    "initiative, Canceled, CANCELED",
    "initiative, Mystery, BACKLOG",
    "priority, 1, URGENT",
    "priority, 2, HIGH",
    "priority, 3, MEDIUM",
    "priority, 4, LOW",
    "priority, 9, NONE",
    "priority,, NONE"
  })
  void mapsProjectInitiativeAndPriorityValues(String kind, String value, String expected) {
    Enum<?> mapped =
        switch (kind) {
          case "project" -> LinearStatusMapper.projectCategory(value);
          case "initiative" -> LinearStatusMapper.initiativeCategory(value);
          default -> LinearStatusMapper.priority(value == null ? null : Integer.valueOf(value));
        };

    assertThat(mapped.name()).isEqualTo(expected);
  }
}
