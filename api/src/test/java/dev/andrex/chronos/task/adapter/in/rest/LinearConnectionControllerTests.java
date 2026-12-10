package dev.andrex.chronos.task.adapter.in.rest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import dev.andrex.chronos.task.application.CheckLinearConnectionUseCase;
import dev.andrex.chronos.task.application.ConnectionStatus;
import dev.andrex.chronos.task.application.LinearNotConnectedException;
import dev.andrex.chronos.task.application.LinearUnavailableException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@WebMvcTest(LinearConnectionController.class)
class LinearConnectionControllerTests {

  @Autowired private MockMvcTester mvc;
  @MockitoBean private CheckLinearConnectionUseCase checkConnection;

  @Test
  void returnsOnlyTheStatus() {
    when(checkConnection.execute()).thenReturn(ConnectionStatus.CONNECTED);

    assertThat(mvc.get().uri("/api/linear/connection"))
        .hasStatusOk()
        .bodyJson()
        .isStrictlyEqualTo("{\"status\":\"CONNECTED\"}");
  }

  @Test
  void linearFailureIsBadGatewayProblemWithFixedDetail() {
    when(checkConnection.execute()).thenThrow(new LinearUnavailableException());

    assertThat(mvc.get().uri("/api/linear/connection"))
        .hasStatus(HttpStatus.BAD_GATEWAY)
        .hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
        .bodyJson()
        .extractingPath("$.detail")
        .isEqualTo("Linear could not be reached or failed.");
  }

  @Test
  void notConnectedIsConflictProblem() {
    when(checkConnection.execute()).thenThrow(new LinearNotConnectedException());

    assertThat(mvc.get().uri("/api/linear/connection"))
        .hasStatus(HttpStatus.CONFLICT)
        .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
  }
}
