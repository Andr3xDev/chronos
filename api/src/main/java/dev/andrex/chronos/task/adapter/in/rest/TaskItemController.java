package dev.andrex.chronos.task.adapter.in.rest;

import dev.andrex.chronos.task.application.ListOpenTaskItemsUseCase;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/linear/items")
public class TaskItemController {

  private final ListOpenTaskItemsUseCase listOpenItems;

  public TaskItemController(ListOpenTaskItemsUseCase listOpenItems) {
    this.listOpenItems = listOpenItems;
  }

  @GetMapping
  TaskItemsResponse list(@RequestParam(defaultValue = "false") boolean refresh) {
    return TaskItemsResponse.from(listOpenItems.execute(refresh));
  }
}
