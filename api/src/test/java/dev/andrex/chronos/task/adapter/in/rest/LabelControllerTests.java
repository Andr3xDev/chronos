package dev.andrex.chronos.task.adapter.in.rest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import dev.andrex.chronos.task.application.ListLabelsUseCase;
import dev.andrex.chronos.task.domain.TaskLabel;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@WebMvcTest(LabelController.class)
class LabelControllerTests {

  @Autowired private MockMvcTester mvc;
  @MockitoBean private ListLabelsUseCase listLabels;

  @Test
  void returnsIdAndNamePairs() {
    when(listLabels.execute())
        .thenReturn(List.of(new TaskLabel("l1", "bug"), new TaskLabel("l2", "ui")));

    assertThat(mvc.get().uri("/api/labels"))
        .hasStatusOk()
        .bodyJson()
        .isStrictlyEqualTo("[{\"id\":\"l1\",\"name\":\"bug\"},{\"id\":\"l2\",\"name\":\"ui\"}]");
  }
}
