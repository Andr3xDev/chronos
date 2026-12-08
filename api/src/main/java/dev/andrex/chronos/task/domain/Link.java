package dev.andrex.chronos.task.domain;

import dev.andrex.chronos.shared.domain.Require;
import dev.andrex.chronos.task.domain.enums.LinkKind;
import dev.andrex.chronos.task.domain.enums.LinkProvider;

/** Reference to an external item. Equality over all three parts defines a duplicate. */
public record Link(LinkProvider provider, LinkKind kind, String externalId) {

  public Link {
    Require.notNull(provider, "link provider");
    Require.notNull(kind, "link kind");
    Require.notBlank(externalId, "link externalId");
  }
}
