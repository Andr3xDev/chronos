package dev.andrex.chronos.task.adapter.out.linear;

import java.util.List;

/** Shapes of the GraphQL data the three item queries return. Fields can be null. */
final class LinearPayload {

  private LinearPayload() {}

  record IssuesData(Page<Issue> issues) {}

  record ProjectsData(Page<Project> projects) {}

  record InitiativesData(Page<Initiative> initiatives) {}

  record Page<N>(List<N> nodes, PageInfo pageInfo) {}

  record PageInfo(boolean hasNextPage, String endCursor) {}

  record Nodes<N>(List<N> nodes) {}

  record Ref(String id, String name) {}

  record Named(String name) {}

  record Status(String name, String type) {}

  record IssueProject(String id, String name, Nodes<Ref> initiatives) {}

  record Issue(
      String id,
      String title,
      String url,
      Integer priority,
      Double estimate,
      String dueDate,
      Status state,
      Named assignee,
      IssueProject project,
      Nodes<Ref> labels) {}

  record Project(
      String id,
      String name,
      String url,
      Integer priority,
      String targetDate,
      Status status,
      Nodes<Ref> labels,
      Nodes<Ref> initiatives) {}

  record Initiative(String id, String name, String url, String targetDate, String status) {}
}
