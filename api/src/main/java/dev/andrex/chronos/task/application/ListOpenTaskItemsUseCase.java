package dev.andrex.chronos.task.application;

import org.springframework.stereotype.Service;

@Service
public class ListOpenTaskItemsUseCase {

  private final OpenTaskItemsCache cache;

  public ListOpenTaskItemsUseCase(OpenTaskItemsCache cache) {
    this.cache = cache;
  }

  public OpenTaskItems execute(boolean refresh) {
    return cache.get(refresh);
  }
}
