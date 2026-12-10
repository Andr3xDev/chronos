package dev.andrex.chronos.task.adapter.in.rest;

import dev.andrex.chronos.task.domain.Link;
import dev.andrex.chronos.task.domain.enums.LinkKind;
import dev.andrex.chronos.task.domain.enums.LinkProvider;

public record LinkResponse(LinkProvider provider, LinkKind kind, String externalId) {

  static LinkResponse from(Link link) {
    return new LinkResponse(link.provider(), link.kind(), link.externalId());
  }
}
