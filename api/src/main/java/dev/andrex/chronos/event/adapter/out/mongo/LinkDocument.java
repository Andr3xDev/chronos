package dev.andrex.chronos.event.adapter.out.mongo;

import dev.andrex.chronos.task.domain.Link;
import dev.andrex.chronos.task.domain.enums.LinkKind;
import dev.andrex.chronos.task.domain.enums.LinkProvider;

record LinkDocument(LinkProvider provider, LinkKind kind, String externalId) {

  static LinkDocument from(Link link) {
    return new LinkDocument(link.provider(), link.kind(), link.externalId());
  }

  Link toLink() {
    return new Link(provider, kind, externalId);
  }
}
