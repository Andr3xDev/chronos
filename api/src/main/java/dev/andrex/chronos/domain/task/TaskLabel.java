package dev.andrex.chronos.domain.task;

import dev.andrex.chronos.domain.Require;

public record TaskLabel(String id, String name) {

  public TaskLabel {
    Require.notBlank(id, "label id");
    Require.notBlank(name, "label name");
  }
}
