package dev.andrex.chronos.task.application;

import dev.andrex.chronos.task.domain.TaskItem;
import java.util.List;

/** {@code truncated} is true when the source stopped reading at its page cap. */
public record OpenTaskItems(List<TaskItem> items, boolean truncated) {

  public OpenTaskItems {
    items = List.copyOf(items);
  }
}
