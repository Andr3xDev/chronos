package dev.andrex.chronos.task.adapter.out.linear;

import dev.andrex.chronos.task.application.FindTaskItemsByLinksUseCase;

final class LinearQueries {

  static final String CONNECTION_CHECK = "query { viewer { id } }";

  private static final String INITIATIVE_FIELDS = "id name url targetDate status";

  static final String INITIATIVES =
      """
      query($after: String) {
        initiatives(first: 100, after: $after) {
          nodes { %s }
          pageInfo { hasNextPage endCursor }
        }
      }
      """
          .formatted(INITIATIVE_FIELDS);

  static final String INITIATIVES_BY_IDS = byIds("initiatives", INITIATIVE_FIELDS);

  private static final String NESTED_INITIATIVES = "initiatives(first: 10) { nodes { id name } }";

  private LinearQueries() {}

  /** Open issues only: the server drops completed, canceled and duplicate states. */
  static String issues(boolean withInitiatives) {
    return """
    query($after: String) {
      issues(
        first: 100,
        after: $after,
        filter: { state: { type: { nin: ["completed", "canceled", "duplicate"] } } }
      ) {
        nodes { %s }
        pageInfo { hasNextPage endCursor }
      }
    }
    """
        .formatted(issueFields(withInitiatives));
  }

  static String projects(boolean withInitiatives) {
    return """
    query($after: String) {
      projects(first: 100, after: $after) {
        nodes { %s }
        pageInfo { hasNextPage endCursor }
      }
    }
    """
        .formatted(projectFields(withInitiatives));
  }

  static String issuesByIds(boolean withInitiatives) {
    return byIds("issues", issueFields(withInitiatives));
  }

  static String projectsByIds(boolean withInitiatives) {
    return byIds("projects", projectFields(withInitiatives));
  }

  /**
   * Closed and archived items included: a linked item stays real after it closes. One page holds
   * the whole answer because a lookup carries at most {@code MAX_LINKS_PER_LOOKUP} links.
   */
  private static String byIds(String connection, String fields) {
    return """
    query($ids: [ID!]!) {
      %s(
        first: %d,
        includeArchived: true,
        filter: { id: { in: $ids } }
      ) {
        nodes { %s }
      }
    }
    """
        .formatted(connection, FindTaskItemsByLinksUseCase.MAX_LINKS_PER_LOOKUP, fields);
  }

  private static String issueFields(boolean withInitiatives) {
    return """
    id title url priority estimate dueDate
    state { name type }
    assignee { name }
    project { id name %s }
    labels(first: 10) { nodes { id name } }
    """
        .formatted(nested(withInitiatives));
  }

  private static String projectFields(boolean withInitiatives) {
    return """
    id name url priority targetDate
    status { name type }
    labels(first: 10) { nodes { id name } }
    %s
    """
        .formatted(nested(withInitiatives));
  }

  private static String nested(boolean withInitiatives) {
    return withInitiatives ? NESTED_INITIATIVES : "";
  }
}
