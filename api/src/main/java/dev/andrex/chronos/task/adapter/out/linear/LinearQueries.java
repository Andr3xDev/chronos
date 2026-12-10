package dev.andrex.chronos.task.adapter.out.linear;

final class LinearQueries {

  static final String CONNECTION_CHECK = "query { viewer { id } }";

  static final String INITIATIVES =
      """
      query($after: String) {
        initiatives(first: 100, after: $after) {
          nodes { id name url targetDate status }
          pageInfo { hasNextPage endCursor }
        }
      }
      """;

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
        nodes {
          id title url priority estimate dueDate
          state { name type }
          assignee { name }
          project { id name %s }
          labels(first: 10) { nodes { id name } }
        }
        pageInfo { hasNextPage endCursor }
      }
    }
    """
        .formatted(nested(withInitiatives));
  }

  static String projects(boolean withInitiatives) {
    return """
    query($after: String) {
      projects(first: 100, after: $after) {
        nodes {
          id name url priority targetDate
          status { name type }
          labels(first: 10) { nodes { id name } }
          %s
        }
        pageInfo { hasNextPage endCursor }
      }
    }
    """
        .formatted(nested(withInitiatives));
  }

  private static String nested(boolean withInitiatives) {
    return withInitiatives ? NESTED_INITIATIVES : "";
  }
}
