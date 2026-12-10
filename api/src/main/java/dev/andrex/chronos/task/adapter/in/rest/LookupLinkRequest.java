package dev.andrex.chronos.task.adapter.in.rest;

import dev.andrex.chronos.task.domain.Link;
import dev.andrex.chronos.task.domain.enums.LinkKind;
import dev.andrex.chronos.task.domain.enums.LinkProvider;
import jakarta.validation.constraints.NotNull;

public record LookupLinkRequest(@NotNull LinkKind kind, String externalId) {

  Link toLink() {
    return new Link(LinkProvider.LINEAR, kind, externalId);
  }
}
