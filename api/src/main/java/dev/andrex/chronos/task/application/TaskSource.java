package dev.andrex.chronos.task.application;

import dev.andrex.chronos.task.domain.Link;
import dev.andrex.chronos.task.domain.TaskItem;
import java.util.Collection;
import java.util.List;

/** Port to the system that owns the tasks. */
public interface TaskSource {

  OpenTaskItems listOpen();

  /** Found items only, open or closed. An unknown link is absent, never an error. */
  List<TaskItem> findByLinks(Collection<Link> links);
}
