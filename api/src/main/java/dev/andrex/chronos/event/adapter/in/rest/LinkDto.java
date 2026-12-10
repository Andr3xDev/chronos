package dev.andrex.chronos.event.adapter.in.rest;

import dev.andrex.chronos.task.domain.Link;
import dev.andrex.chronos.task.domain.enums.LinkKind;
import dev.andrex.chronos.task.domain.enums.LinkProvider;
import jakarta.validation.constraints.NotNull;

public record LinkDto(
    @NotNull LinkProvider provider, @NotNull LinkKind kind, @NotNull String externalId) {

  static LinkDto from(Link link) {
    return new LinkDto(link.provider(), link.kind(), link.externalId());
  }

  Link toLink() {
    return new Link(provider, kind, externalId);
  }
}
