package dev.andrex.chronos.task.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import dev.andrex.chronos.task.domain.Link;
import dev.andrex.chronos.task.domain.TaskItem;
import dev.andrex.chronos.task.domain.enums.LinkKind;
import dev.andrex.chronos.task.domain.enums.LinkProvider;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

class FindTaskItemsByLinksUseCaseTests {

  private static final Link ISSUE = new Link(LinkProvider.LINEAR, LinkKind.ISSUE, "a");
  private static final Link PROJECT = new Link(LinkProvider.LINEAR, LinkKind.PROJECT, "a");

  private final TaskSource source = mock(TaskSource.class);
  private final FindTaskItemsByLinksUseCase useCase = new FindTaskItemsByLinksUseCase(source);

  @Test
  void emptyRequestNeverCallsThePort() {
    assertThat(useCase.execute(List.of())).isEmpty();

    verifyNoInteractions(source);
  }

  @Test
  void duplicateLinksReachThePortOnceAndKindsStayDistinct() {
    TaskItem found = mock(TaskItem.class);
    when(source.findByLinks(anyCollection())).thenReturn(List.of(found));

    assertThat(useCase.execute(List.of(ISSUE, ISSUE, PROJECT))).containsExactly(found);

    verify(source).findByLinks(Set.of(ISSUE, PROJECT));
  }
}
