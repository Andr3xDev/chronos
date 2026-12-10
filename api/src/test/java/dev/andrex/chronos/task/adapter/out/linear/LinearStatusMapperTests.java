package dev.andrex.chronos.task.adapter.out.linear;

import static org.assertj.core.api.Assertions.assertThat;

import dev.andrex.chronos.task.domain.enums.TaskPriority;
import dev.andrex.chronos.task.domain.enums.TaskStatusCategory;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullSource;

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

  @ParameterizedTest(name = "project {0} -> {1}")
  @CsvSource({
    "backlog, BACKLOG",
    "planned, TODO",
    "started, IN_PROGRESS",
    "paused, IN_PROGRESS",
    "completed, DONE",
    "canceled, CANCELED",
    "mystery, BACKLOG"
  })
  void mapsProjectStatuses(String type, TaskStatusCategory expected) {
    assertThat(LinearStatusMapper.projectCategory(type)).isEqualTo(expected);
  }

  @ParameterizedTest(name = "initiative {0} -> {1}")
  @CsvSource({
    "Proposed, BACKLOG",
    "Planned, TODO",
    "Active, IN_PROGRESS",
    "Completed, DONE",
    "Canceled, CANCELED",
    "Mystery, BACKLOG"
  })
  void mapsInitiativeStatuses(String status, TaskStatusCategory expected) {
    assertThat(LinearStatusMapper.initiativeCategory(status)).isEqualTo(expected);
  }

  @ParameterizedTest(name = "priority {0} -> {1}")
  @CsvSource({"0, NONE", "1, URGENT", "2, HIGH", "3, MEDIUM", "4, LOW", "9, NONE"})
  void mapsPriority(int linearPriority, TaskPriority expected) {
    assertThat(LinearStatusMapper.priority(linearPriority)).isEqualTo(expected);
  }

  @ParameterizedTest
  @NullSource
  void missingPriorityIsNone(Integer linearPriority) {
    assertThat(LinearStatusMapper.priority(linearPriority)).isEqualTo(TaskPriority.NONE);
  }
}
