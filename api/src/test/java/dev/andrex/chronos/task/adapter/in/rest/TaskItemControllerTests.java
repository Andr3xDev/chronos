package dev.andrex.chronos.task.adapter.in.rest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import dev.andrex.chronos.task.application.FindTaskItemsByLinksUseCase;
import dev.andrex.chronos.task.application.LinearNotConnectedException;
import dev.andrex.chronos.task.application.LinearUnavailableException;
import dev.andrex.chronos.task.application.ListOpenTaskItemsUseCase;
import dev.andrex.chronos.task.application.OpenTaskItems;
import dev.andrex.chronos.task.domain.Link;
import dev.andrex.chronos.task.domain.TaskItem;
import dev.andrex.chronos.task.domain.TaskLabel;
import dev.andrex.chronos.task.domain.enums.LinkKind;
import dev.andrex.chronos.task.domain.enums.LinkProvider;
import dev.andrex.chronos.task.domain.enums.TaskPriority;
import dev.andrex.chronos.task.domain.enums.TaskStatusCategory;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@WebMvcTest(TaskItemController.class)
class TaskItemControllerTests {

  private static final TaskItem ITEM =
      new TaskItem(
          new Link(LinkProvider.LINEAR, LinkKind.ISSUE, "uuid-1"),
          "Fix login",
          "https://linear.app/x",
          "In Review",
          TaskStatusCategory.IN_REVIEW,
          TaskPriority.HIGH,
          LocalDate.of(2026, 12, 9),
          2.5,
          "Ana",
          "Auth",
          List.of(new TaskLabel("l1", "bug")),
          List.of("Q4"));

  @Autowired private MockMvcTester mvc;
  @MockitoBean private ListOpenTaskItemsUseCase listOpenItems;
  @MockitoBean private FindTaskItemsByLinksUseCase findItemsByLinks;

  @Test
  void returnsAnObjectWithItemsAndTruncatedFlag() {
    when(listOpenItems.execute(false)).thenReturn(new OpenTaskItems(List.of(ITEM), true));

    assertThat(mvc.get().uri("/api/linear/items"))
        .hasStatusOk()
        .bodyJson()
        .isStrictlyEqualTo(
            """
            {"items":[{"link":{"provider":"LINEAR","kind":"ISSUE","externalId":"uuid-1"},
            "title":"Fix login","url":"https://linear.app/x","statusName":"In Review",
            "statusCategory":"IN_REVIEW","priority":"HIGH","dueDate":"2026-12-09","estimate":2.5,
            "assignee":"Ana","project":"Auth","labels":[{"id":"l1","name":"bug"}],
            "initiatives":["Q4"]}],"truncated":true}
            """);
  }

  @Test
  void passesTheRefreshFlagToTheUseCase() {
    when(listOpenItems.execute(true)).thenReturn(new OpenTaskItems(List.of(), false));

    assertThat(mvc.get().uri("/api/linear/items?refresh=true")).hasStatusOk();

    verify(listOpenItems).execute(true);
  }

  private static final String ONE_LINK =
      "{\"links\":[{\"kind\":\"ISSUE\",\"externalId\":\"uuid-1\"}]}";

  private MockMvcTester.MockMvcRequestBuilder lookup(String body) {
    return mvc.post()
        .uri("/api/linear/items/lookup")
        .contentType(MediaType.APPLICATION_JSON)
        .content(body);
  }

  @Test
  void lookupReturnsTheFoundItemsAsAnArray() {
    when(findItemsByLinks.execute(List.of(ITEM.link()))).thenReturn(List.of(ITEM));

    assertThat(lookup(ONE_LINK))
        .hasStatusOk()
        .bodyJson()
        .isStrictlyEqualTo(
            """
            [{"link":{"provider":"LINEAR","kind":"ISSUE","externalId":"uuid-1"},
            "title":"Fix login","url":"https://linear.app/x","statusName":"In Review",
            "statusCategory":"IN_REVIEW","priority":"HIGH","dueDate":"2026-12-09","estimate":2.5,
            "assignee":"Ana","project":"Auth","labels":[{"id":"l1","name":"bug"}],
            "initiatives":["Q4"]}]
            """);
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "{}",
        "{\"links\":null}",
        "{\"links\":[null]}",
        "{\"links\":[{\"kind\":\"EPIC\",\"externalId\":\"x\"}]}",
        "{\"links\":[{\"externalId\":\"x\"}]}",
        "{\"links\":[{\"kind\":\"ISSUE\",\"externalId\":\" \"}]}",
        "{\"links\":[{\"kind\":\"ISSUE\"}]}",
        "not json"
      })
  void malformedLookupIsBadRequest(String body) {
    assertThat(lookup(body)).hasStatus(HttpStatus.BAD_REQUEST);
  }

  @Test
  void lookupOverTheLimitIsBadRequest() {
    String links =
        IntStream.rangeClosed(1, FindTaskItemsByLinksUseCase.MAX_LINKS_PER_LOOKUP + 1)
            .mapToObj(number -> "{\"kind\":\"ISSUE\",\"externalId\":\"id-" + number + "\"}")
            .collect(Collectors.joining(","));

    assertThat(lookup("{\"links\":[" + links + "]}")).hasStatus(HttpStatus.BAD_REQUEST);
  }

  @Test
  void lookupNotConnectedIsConflictProblem() {
    when(findItemsByLinks.execute(List.of(ITEM.link())))
        .thenThrow(new LinearNotConnectedException());

    assertThat(lookup(ONE_LINK))
        .hasStatus(HttpStatus.CONFLICT)
        .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
  }

  @Test
  void lookupLinearFailureIsBadGatewayProblem() {
    when(findItemsByLinks.execute(List.of(ITEM.link())))
        .thenThrow(new LinearUnavailableException());

    assertThat(lookup(ONE_LINK))
        .hasStatus(HttpStatus.BAD_GATEWAY)
        .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
  }

  @Test
  void notConnectedIsConflictProblem() {
    when(listOpenItems.execute(false)).thenThrow(new LinearNotConnectedException());

    assertThat(mvc.get().uri("/api/linear/items"))
        .hasStatus(HttpStatus.CONFLICT)
        .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
  }

  @Test
  void linearFailureIsBadGatewayProblem() {
    when(listOpenItems.execute(false)).thenThrow(new LinearUnavailableException());

    assertThat(mvc.get().uri("/api/linear/items"))
        .hasStatus(HttpStatus.BAD_GATEWAY)
        .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
  }
}
