package dev.andrex.chronos.task.application;

import dev.andrex.chronos.task.domain.TaskLabel;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

@Service
public class ListLabelsUseCase {

  private static final Comparator<TaskLabel> BY_NAME_THEN_ID =
      Comparator.comparing(TaskLabel::name, String.CASE_INSENSITIVE_ORDER)
          .thenComparing(TaskLabel::id);

  private final OpenTaskItemsCache cache;

  public ListLabelsUseCase(OpenTaskItemsCache cache) {
    this.cache = cache;
  }

  /** Labels of the cached open items, distinct by id (first name wins). */
  public List<TaskLabel> execute() {
    Map<String, TaskLabel> byId = new LinkedHashMap<>();
    cache.get(false).items().stream()
        .flatMap(item -> item.labels().stream())
        .forEach(label -> byId.putIfAbsent(label.id(), label));
    return byId.values().stream().sorted(BY_NAME_THEN_ID).toList();
  }
}
