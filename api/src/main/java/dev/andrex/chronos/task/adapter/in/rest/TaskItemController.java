package dev.andrex.chronos.task.adapter.in.rest;

import dev.andrex.chronos.task.application.FindTaskItemsByLinksUseCase;
import dev.andrex.chronos.task.application.ListOpenTaskItemsUseCase;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/linear/items")
public class TaskItemController {

  private final ListOpenTaskItemsUseCase listOpenItems;
  private final FindTaskItemsByLinksUseCase findItemsByLinks;

  public TaskItemController(
      ListOpenTaskItemsUseCase listOpenItems, FindTaskItemsByLinksUseCase findItemsByLinks) {
    this.listOpenItems = listOpenItems;
    this.findItemsByLinks = findItemsByLinks;
  }

  @GetMapping
  TaskItemsResponse list(@RequestParam(defaultValue = "false") boolean refresh) {
    return TaskItemsResponse.from(listOpenItems.execute(refresh));
  }

  @PostMapping("/lookup")
  List<TaskItemResponse> lookup(@Valid @RequestBody LookupRequest request) {
    return findItemsByLinks.execute(request.toLinks()).stream()
        .map(TaskItemResponse::from)
        .toList();
  }
}
