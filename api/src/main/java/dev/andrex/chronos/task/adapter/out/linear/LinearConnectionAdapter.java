package dev.andrex.chronos.task.adapter.out.linear;

import dev.andrex.chronos.task.application.ConnectionStatus;
import dev.andrex.chronos.task.application.LinearNotConnectedException;
import dev.andrex.chronos.task.application.TaskProviderConnection;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
class LinearConnectionAdapter implements TaskProviderConnection {

  private final LinearClient client;
  private final LinearProperties properties;

  LinearConnectionAdapter(LinearClient client, LinearProperties properties) {
    this.client = client;
    this.properties = properties;
  }

  @Override
  public ConnectionStatus check() {
    if (properties.apiKey() == null || properties.apiKey().isBlank()) {
      return ConnectionStatus.EMPTY;
    }
    try {
      client.execute(LinearQueries.CONNECTION_CHECK, Map.of(), ViewerData.class);
      return ConnectionStatus.CONNECTED;
    } catch (LinearNotConnectedException rejected) {
      return ConnectionStatus.INVALID;
    }
  }

  record ViewerData(Viewer viewer) {

    record Viewer(String id) {}
  }
}
