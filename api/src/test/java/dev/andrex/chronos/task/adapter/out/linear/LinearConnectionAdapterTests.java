package dev.andrex.chronos.task.adapter.out.linear;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import dev.andrex.chronos.task.adapter.out.linear.LinearConnectionAdapter.ViewerData;
import dev.andrex.chronos.task.application.ConnectionStatus;
import dev.andrex.chronos.task.application.LinearNotConnectedException;
import dev.andrex.chronos.task.application.LinearUnavailableException;
import java.time.Duration;
import java.util.Map;
import org.junit.jupiter.api.Test;

class LinearConnectionAdapterTests {

  private final LinearClient client = mock(LinearClient.class);

  private LinearConnectionAdapter adapterWithKey(String key) {
    return new LinearConnectionAdapter(
        client,
        new LinearProperties(
            "https://linear.test", key, Duration.ofSeconds(1), Duration.ofSeconds(1)));
  }

  @Test
  void missingOrBlankKeyIsEmptyWithoutCallingLinear() {
    assertThat(adapterWithKey(null).check()).isEqualTo(ConnectionStatus.EMPTY);
    assertThat(adapterWithKey(" \n").check()).isEqualTo(ConnectionStatus.EMPTY);

    verifyNoInteractions(client);
  }

  @Test
  void acceptedKeyIsConnected() {
    when(client.execute(any(), any(), eq(ViewerData.class))).thenReturn(new ViewerData(null));

    assertThat(adapterWithKey("key").check()).isEqualTo(ConnectionStatus.CONNECTED);
    verify(client).execute(LinearQueries.CONNECTION_CHECK, Map.of(), ViewerData.class);
  }

  @Test
  void rejectedKeyIsInvalid() {
    when(client.execute(any(), any(), eq(ViewerData.class)))
        .thenThrow(new LinearNotConnectedException());

    assertThat(adapterWithKey("key").check()).isEqualTo(ConnectionStatus.INVALID);
  }

  @Test
  void linearFailurePropagates() {
    when(client.execute(any(), any(), eq(ViewerData.class)))
        .thenThrow(new LinearUnavailableException());

    assertThatThrownBy(() -> adapterWithKey("key").check())
        .isInstanceOf(LinearUnavailableException.class);
  }
}
