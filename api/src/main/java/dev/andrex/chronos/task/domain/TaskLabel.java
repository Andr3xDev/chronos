package dev.andrex.chronos.task.domain;

import dev.andrex.chronos.shared.domain.Require;

public record TaskLabel(String id, String name) {

  public TaskLabel {
    Require.notBlank(id, "label id");
    Require.notBlank(name, "label name");
  }
}
