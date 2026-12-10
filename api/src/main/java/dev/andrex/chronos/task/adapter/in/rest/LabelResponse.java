package dev.andrex.chronos.task.adapter.in.rest;

import dev.andrex.chronos.task.domain.TaskLabel;

public record LabelResponse(String id, String name) {

  static LabelResponse from(TaskLabel label) {
    return new LabelResponse(label.id(), label.name());
  }
}
