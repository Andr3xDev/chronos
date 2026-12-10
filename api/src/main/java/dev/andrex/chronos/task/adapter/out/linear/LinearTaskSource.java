package dev.andrex.chronos.task.adapter.out.linear;

import dev.andrex.chronos.shared.domain.DomainValidationException;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Initiative;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.InitiativesData;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Issue;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.IssuesData;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Page;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.Project;
import dev.andrex.chronos.task.adapter.out.linear.LinearPayload.ProjectsData;
import dev.andrex.chronos.task.application.LinearUnavailableException;
import dev.andrex.chronos.task.application.OpenTaskItems;
import dev.andrex.chronos.task.application.TaskSource;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
class LinearTaskSource implements TaskSource {

  static final int MAX_PAGES_PER_KIND = 10;

  private static final List<String> TRANSIENT_ERROR_MARKERS = List.of("ratelimit", "complexity");

  private static final Logger LOG = LoggerFactory.getLogger(LinearTaskSource.class);

  private final LinearClient client;

  LinearTaskSource(LinearClient client) {
    this.client = client;
  }

  @Override
  public OpenTaskItems listOpen() {
    try {
      return read();
    } catch (DomainValidationException
        | DateTimeParseException
        | NullPointerException
        | ClassCastException malformed) {
      // Class name only and no cause: the message can carry Linear payload values.
      LOG.warn("Linear data could not be mapped: {}", malformed.getClass().getName());
      throw new LinearUnavailableException();
    }
  }

  private OpenTaskItems read() {
    Optional<Kind<Initiative>> initiatives = readInitiatives();
    boolean withInitiatives = initiatives.isPresent();
    Kind<Issue> issues =
        readAll(
            "issues",
            LinearQueries.issues(withInitiatives),
            IssuesData.class,
            IssuesData::issues,
            Issue::id);
    Kind<Project> projects =
        readAll(
            "projects",
            LinearQueries.projects(withInitiatives),
            ProjectsData.class,
            ProjectsData::projects,
            Project::id);
    List<Initiative> initiativeNodes = initiatives.map(Kind::nodes).orElse(List.of());
    boolean truncated =
        issues.truncated()
            || projects.truncated()
            || initiatives.map(Kind::truncated).orElse(false);
    return new OpenTaskItems(
        LinearItemAssembler.assemble(issues.nodes(), projects.nodes(), initiativeNodes), truncated);
  }

  /**
   * Empty when Linear refuses the initiatives query because the plan or schema does not serve it.
   * Transient errors propagate as unavailable so a degraded result is never cached.
   */
  private Optional<Kind<Initiative>> readInitiatives() {
    try {
      return Optional.of(
          readAll(
              "initiatives",
              LinearQueries.INITIATIVES,
              InitiativesData.class,
              InitiativesData::initiatives,
              Initiative::id));
    } catch (LinearGraphQlException refused) {
      if (isTransient(refused.errorType())) {
        throw refused;
      }
      LOG.warn("Linear initiatives not available");
      return Optional.empty();
    }
  }

  // shortcut: the complexity error type string is unconfirmed in Linear's docs (only RATELIMITED
  // is), so match it by substring; replace with the exact string once observed.
  private static boolean isTransient(String errorType) {
    if (errorType == null) {
      return false;
    }
    String lowerCase = errorType.toLowerCase(Locale.ROOT);
    return TRANSIENT_ERROR_MARKERS.stream().anyMatch(lowerCase::contains);
  }

  private <D, N> Kind<N> readAll(
      String kind,
      String query,
      Class<D> dataType,
      Function<D, Page<N>> pageOf,
      Function<N, String> idOf) {
    Map<String, N> nodesById = new LinkedHashMap<>();
    String cursor = null;
    for (int pageNumber = 1; ; pageNumber++) {
      Map<String, Object> variables = cursor == null ? Map.of() : Map.of("after", cursor);
      Page<N> page = pageOf.apply(client.execute(query, variables, dataType));
      page.nodes().forEach(node -> nodesById.putIfAbsent(idOf.apply(node), node));
      if (!page.pageInfo().hasNextPage()) {
        return new Kind<>(List.copyOf(nodesById.values()), false);
      }
      if (pageNumber == MAX_PAGES_PER_KIND) {
        LOG.warn("Linear page cap reached for {}, cap={}", kind, MAX_PAGES_PER_KIND);
        return new Kind<>(List.copyOf(nodesById.values()), true);
      }
      cursor = page.pageInfo().endCursor();
    }
  }

  private record Kind<N>(List<N> nodes, boolean truncated) {}
}
