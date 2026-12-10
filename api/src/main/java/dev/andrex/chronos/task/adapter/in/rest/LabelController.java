package dev.andrex.chronos.task.adapter.in.rest;

import dev.andrex.chronos.task.application.ListLabelsUseCase;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/labels")
public class LabelController {

  private final ListLabelsUseCase listLabels;

  public LabelController(ListLabelsUseCase listLabels) {
    this.listLabels = listLabels;
  }

  @GetMapping
  List<LabelResponse> list() {
    return listLabels.execute().stream().map(LabelResponse::from).toList();
  }
}
