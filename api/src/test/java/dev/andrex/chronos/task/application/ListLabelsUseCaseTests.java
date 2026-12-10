package dev.andrex.chronos.task.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import dev.andrex.chronos.task.domain.Link;
import dev.andrex.chronos.task.domain.TaskItem;
import dev.andrex.chronos.task.domain.TaskLabel;
import dev.andrex.chronos.task.domain.enums.LinkKind;
import dev.andrex.chronos.task.domain.enums.LinkProvider;
import dev.andrex.chronos.task.domain.enums.TaskPriority;
import dev.andrex.chronos.task.domain.enums.TaskStatusCategory;
import java.util.List;
import org.junit.jupiter.api.Test;

class ListLabelsUseCaseTests {

  private final OpenTaskItemsCache cache = mock(OpenTaskItemsCache.class);
  private final ListLabelsUseCase useCase = new ListLabelsUseCase(cache);

  private static TaskItem item(LinkKind kind, TaskLabel... labels) {
    return new TaskItem(
        new Link(LinkProvider.LINEAR, kind, "ext-" + labels.length),
        "Title",
        "https://linear.app/x",
        "Todo",
        TaskStatusCategory.TODO,
        TaskPriority.NONE,
        null,
        null,
        null,
        null,
        List.of(labels),
        List.of());
  }

  private void cacheHolds(TaskItem... items) {
    when(cache.get(false)).thenReturn(new OpenTaskItems(List.of(items), false));
  }

  @Test
  void labelsAreDistinctByIdAndFirstNameWins() {
    cacheHolds(
        item(LinkKind.ISSUE, new TaskLabel("l1", "bug")),
        item(LinkKind.ISSUE, new TaskLabel("l1", "renamed"), new TaskLabel("l2", "ui")));

    assertThat(useCase.execute())
        .containsExactly(new TaskLabel("l1", "bug"), new TaskLabel("l2", "ui"));
    verify(cache).get(false);
  }

  @Test
  void sortIgnoresCaseAndBreaksTiesById() {
    cacheHolds(
        item(
            LinkKind.ISSUE,
            new TaskLabel("z", "Zeta"),
            new TaskLabel("b", "alpha"),
            new TaskLabel("a", "alpha")));

    assertThat(useCase.execute()).extracting(TaskLabel::id).containsExactly("a", "b", "z");
  }

  @Test
  void projectLabelsAreIncluded() {
    cacheHolds(item(LinkKind.PROJECT, new TaskLabel("p1", "roadmap")));

    assertThat(useCase.execute()).containsExactly(new TaskLabel("p1", "roadmap"));
  }

  @Test
  void noLabelsReturnsEmpty() {
    cacheHolds(item(LinkKind.ISSUE));

    assertThat(useCase.execute()).isEmpty();
  }

  @Test
  void cacheFailurePropagates() {
    when(cache.get(false)).thenThrow(new LinearUnavailableException());

    assertThatThrownBy(useCase::execute).isInstanceOf(LinearUnavailableException.class);
  }
}
