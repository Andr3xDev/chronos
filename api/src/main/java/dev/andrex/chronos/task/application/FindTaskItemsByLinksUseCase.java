package dev.andrex.chronos.task.application;

import dev.andrex.chronos.task.domain.Link;
import dev.andrex.chronos.task.domain.TaskItem;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class FindTaskItemsByLinksUseCase {

  /** Also the page size of the by-id Linear queries, so one page always holds the whole answer. */
  public static final int MAX_LINKS_PER_LOOKUP = 50;

  private final TaskSource source;

  public FindTaskItemsByLinksUseCase(TaskSource source) {
    this.source = source;
  }

  public List<TaskItem> execute(Collection<Link> links) {
    Collection<Link> distinct = new LinkedHashSet<>(links);
    return distinct.isEmpty() ? List.of() : source.findByLinks(distinct);
  }
}
