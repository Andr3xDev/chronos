package dev.andrex.chronos.task.adapter.in.rest;

import dev.andrex.chronos.task.application.FindTaskItemsByLinksUseCase;
import dev.andrex.chronos.task.domain.Link;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record LookupRequest(
    @NotNull @Size(max = FindTaskItemsByLinksUseCase.MAX_LINKS_PER_LOOKUP)
        List<@NotNull @Valid LookupLinkRequest> links) {

  List<Link> toLinks() {
    return links.stream().map(LookupLinkRequest::toLink).toList();
  }
}
