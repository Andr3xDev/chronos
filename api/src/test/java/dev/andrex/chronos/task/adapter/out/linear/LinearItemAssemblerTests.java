package dev.andrex.chronos.task.adapter.out.linear;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Initiative;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Issue;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.IssueProject;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Named;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Nodes;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Project;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Ref;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Status;
import dev.andrex.chronos.task.domain.Link;
import dev.andrex.chronos.task.domain.TaskItem;
import dev.andrex.chronos.task.domain.TaskLabel;
import dev.andrex.chronos.task.domain.enums.LinkKind;
import dev.andrex.chronos.task.domain.enums.LinkProvider;
import dev.andrex.chronos.task.domain.enums.TaskPriority;
import dev.andrex.chronos.task.domain.enums.TaskStatusCategory;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;

class LinearItemAssemblerTests {

  private static final Status STARTED = new Status("In Progress", "started");
  private static final Status COMPLETED = new Status("Done", "completed");
  private static final Status PROJECT_STARTED = new Status("Started", "started");

  private static Nodes<Ref> refs(String... ids) {
    return new Nodes<>(Arrays.stream(ids).map(id -> new Ref(id, "name-" + id)).toList());
  }

  private static IssueProject project(String id, String... initiativeIds) {
    return new IssueProject(id, "project-" + id, refs(initiativeIds));
  }

  private static Issue issue(String id, Double estimate, Status state, IssueProject project) {
    return new Issue(
        id,
        "title-" + id,
        "https://l/" + id,
        2,
        estimate,
        "2026-03-05",
        state,
        new Named("Ana"),
        project,
        refs("label-" + id));
  }

  private static Project projectNode(String id, Status status) {
    return new Project(
        id, "project-" + id, "https://l/" + id, 3, "2026-04-01", status, refs("l1"), refs("i1"));
  }

  private static Initiative initiativeNode(String id, String status) {
    return new Initiative(id, "initiative-" + id, "https://l/" + id, "2026-05-01", status);
  }

  private static TaskItem find(List<TaskItem> items, LinkKind kind, String id) {
    return items.stream()
        .filter(item -> item.link().kind() == kind && item.link().externalId().equals(id))
        .findFirst()
        .orElseThrow();
  }

  @Test
  void mapsAnIssueWithAllFields() {
    List<TaskItem> items =
        LinearItemAssembler.assemble(
            List.of(issue("a", 5.0, STARTED, project("p1", "i1"))), List.of(), List.of());

    assertThat(items)
        .containsExactly(
            new TaskItem(
                new Link(LinkProvider.LINEAR, LinkKind.ISSUE, "a"),
                "title-a",
                "https://l/a",
                "In Progress",
                TaskStatusCategory.IN_PROGRESS,
                TaskPriority.HIGH,
                LocalDate.of(2026, 3, 5),
                5.0,
                "Ana",
                "project-p1",
                List.of(new TaskLabel("label-a", "name-label-a")),
                List.of("name-i1")));
  }

  @Test
  void issueWithoutEstimateKeepsItNull() {
    List<TaskItem> items =
        LinearItemAssembler.assemble(
            List.of(issue("a", null, STARTED, null)), List.of(), List.of());

    assertThat(items.get(0).estimate()).isNull();
  }

  @Test
  void projectSumCountsOpenIssuesOnly() {
    List<Issue> issues =
        List.of(
            issue("a", 3.0, STARTED, project("p1")),
            issue("b", 2.0, STARTED, project("p1")),
            issue("c", null, STARTED, project("p1")),
            issue("d", 8.0, COMPLETED, project("p1")));

    List<TaskItem> items =
        LinearItemAssembler.assemble(
            issues, List.of(projectNode("p1", PROJECT_STARTED)), List.of());

    assertThat(find(items, LinkKind.PROJECT, "p1").estimate()).isEqualTo(5.0);
    assertThat(items).noneMatch(item -> item.link().externalId().equals("d"));
  }

  @Test
  void initiativeSumsOverItsProjectsAndCountsAProjectInEveryInitiative() {
    List<Issue> issues =
        List.of(
            issue("a", 3.0, STARTED, project("p1", "i1", "i2")),
            issue("b", 2.0, STARTED, project("p2", "i1")));

    List<TaskItem> items =
        LinearItemAssembler.assemble(
            issues,
            List.of(),
            List.of(initiativeNode("i1", "Active"), initiativeNode("i2", "Active")));

    assertThat(find(items, LinkKind.INITIATIVE, "i1").estimate()).isEqualTo(5.0);
    assertThat(find(items, LinkKind.INITIATIVE, "i2").estimate()).isEqualTo(3.0);
  }

  @Test
  void projectAndInitiativeWithoutIssuesGetZero() {
    List<TaskItem> items =
        LinearItemAssembler.assemble(
            List.of(),
            List.of(projectNode("p1", PROJECT_STARTED)),
            List.of(initiativeNode("i1", "Planned")));

    assertThat(items).extracting(TaskItem::estimate).containsExactly(0.0, 0.0);
  }

  @Test
  void dropsClosedProjectsAndInitiativesAndKeepsKindOrder() {
    List<TaskItem> items =
        LinearItemAssembler.assemble(
            List.of(issue("a", 1.0, STARTED, null)),
            List.of(
                projectNode("open", PROJECT_STARTED),
                projectNode("done", new Status("Completed", "completed")),
                projectNode("gone", new Status("Canceled", "canceled"))),
            List.of(initiativeNode("i-open", "Proposed"), initiativeNode("i-done", "Completed")));

    assertThat(items)
        .extracting(item -> item.link().externalId())
        .containsExactly("a", "open", "i-open");
    assertThat(items.get(2).statusCategory()).isEqualTo(TaskStatusCategory.BACKLOG);
  }

  @Test
  void nullNestedNodesReadAsAbsent() {
    Issue bare = new Issue("a", "t", "u", null, null, null, STARTED, null, null, new Nodes<>(null));
    Project bareProject =
        new Project("p", "p", "u", null, null, PROJECT_STARTED, null, new Nodes<>(null));
    Initiative bareInitiative = new Initiative("i", "i", "u", null, "Active");

    List<TaskItem> items =
        LinearItemAssembler.assemble(List.of(bare), List.of(bareProject), List.of(bareInitiative));

    assertThat(items).hasSize(3);
    TaskItem issueItem = items.get(0);
    assertThat(issueItem.assignee()).isNull();
    assertThat(issueItem.project()).isNull();
    assertThat(issueItem.dueDate()).isNull();
    assertThat(issueItem.priority()).isEqualTo(TaskPriority.NONE);
    assertThat(issueItem.labels()).isEmpty();
    assertThat(issueItem.initiatives()).isEmpty();
    assertThat(items.get(1).labels()).isEmpty();
    assertThat(items.get(1).initiatives()).isEmpty();
    assertThat(items.get(1).dueDate()).isNull();
    assertThat(items.get(2).dueDate()).isNull();
  }

  @Test
  void assembleFoundKeepsClosedItemsAndDoesNotSumEffort() {
    List<TaskItem> items =
        LinearItemAssembler.assembleFound(
            List.of(
                issue("done", 3.0, COMPLETED, project("p1", "i1")),
                issue("gone", 2.0, new Status("Canceled", "canceled"), null)),
            List.of(projectNode("p1", new Status("Completed", "completed"))),
            List.of(initiativeNode("i1", "Canceled")));

    assertThat(items)
        .extracting(item -> item.link().externalId(), TaskItem::statusCategory, TaskItem::estimate)
        .containsExactly(
            tuple("done", TaskStatusCategory.DONE, 3.0),
            tuple("gone", TaskStatusCategory.CANCELED, 2.0),
            tuple("p1", TaskStatusCategory.DONE, null),
            tuple("i1", TaskStatusCategory.CANCELED, null));
    assertThat(find(items, LinkKind.ISSUE, "done").labels())
        .containsExactly(new TaskLabel("label-done", "name-label-done"));
    assertThat(find(items, LinkKind.ISSUE, "done").initiatives()).containsExactly("name-i1");
  }

  @Test
  void issueProjectWithoutInitiativesNodeReadsAsEmpty() {
    Issue issue = issue("a", 2.0, STARTED, new IssueProject("p1", "p1", null));

    List<TaskItem> items = LinearItemAssembler.assemble(List.of(issue), List.of(), List.of());

    assertThat(items.get(0).initiatives()).isEmpty();
  }
}
