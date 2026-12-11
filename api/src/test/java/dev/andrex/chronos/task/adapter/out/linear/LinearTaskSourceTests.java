package dev.andrex.chronos.task.adapter.out.linear;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import dev.andrex.chronos.task.application.LinearUnavailableException;
import dev.andrex.chronos.task.application.OpenTaskItems;
import dev.andrex.chronos.task.domain.Link;
import dev.andrex.chronos.task.domain.TaskItem;
import dev.andrex.chronos.task.domain.enums.LinkKind;
import dev.andrex.chronos.task.domain.enums.LinkProvider;
import dev.andrex.chronos.task.domain.enums.TaskStatusCategory;
import java.time.Duration;
import java.util.List;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.ClientHttpRequest;
import org.springframework.mock.http.client.MockClientHttpRequest;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.client.ResponseCreator;
import org.springframework.web.client.RestClient;

class LinearTaskSourceTests {

  private static final String URL = "https://linear.test/graphql";
  private static final String NO_MORE_PAGES = "{\"hasNextPage\":false,\"endCursor\":null}";
  private static final String GRAPHQL_ERROR =
      "{\"errors\":[{\"message\":\"x\",\"extensions\":{\"type\":\"invalid input\"}}]}";
  private static final String RATE_LIMITED_ERROR =
      "{\"errors\":[{\"message\":\"x\","
          + "\"extensions\":{\"type\":\"Ratelimited\",\"code\":\"RATELIMITED\"}}]}";
  private static final String COMPLEXITY_ERROR =
      "{\"errors\":[{\"message\":\"x\","
          + "\"extensions\":{\"type\":\"query complexity too high\"}}]}";

  private final ListAppender<ILoggingEvent> logs = new ListAppender<>();
  private final Logger sourceLogger = (Logger) LoggerFactory.getLogger(LinearTaskSource.class);
  private MockRestServiceServer server;
  private LinearTaskSource source;

  @BeforeEach
  void setUp() {
    logs.start();
    sourceLogger.addAppender(logs);
    RestClient.Builder builder = RestClient.builder().baseUrl(URL);
    server = MockRestServiceServer.bindTo(builder).build();
    source =
        new LinearTaskSource(
            new LinearClient(
                builder.build(),
                new LinearProperties(
                    URL, "fake-key", Duration.ofSeconds(1), Duration.ofSeconds(1))));
  }

  @AfterEach
  void releaseLogs() {
    sourceLogger.detachAppender(logs);
  }

  private static ResponseCreator json(String body) {
    return withStatus(HttpStatus.OK).contentType(MediaType.APPLICATION_JSON).body(body);
  }

  private void respondWith(String body) {
    respondWith(json(body));
  }

  private void respondWith(ResponseCreator response) {
    server.expect(requestTo(URL)).andExpect(method(HttpMethod.POST)).andRespond(response);
  }

  private static String page(String kind, String nodes, String pageInfo) {
    return "{\"data\":{\"%s\":{\"nodes\":[%s],\"pageInfo\":%s}}}".formatted(kind, nodes, pageInfo);
  }

  private static String pageInfo(boolean hasNext, String cursor) {
    return "{\"hasNextPage\":%s,\"endCursor\":\"%s\"}".formatted(hasNext, cursor);
  }

  private static String issue(String id) {
    return issue(id, "\"Title " + id + "\"", "\"2026-03-05\"");
  }

  private static String issue(String id, String title, String dueDate) {
    return ("{\"id\":\"%s\",\"title\":%s,\"url\":\"https://l/%s\",\"priority\":1,\"estimate\":2,"
            + "\"dueDate\":%s,\"state\":{\"name\":\"Todo\",\"type\":\"unstarted\"}}")
        .formatted(id, title, id, dueDate);
  }

  private void respondInitiatives(String nodes) {
    respondWith(page("initiatives", nodes, NO_MORE_PAGES));
  }

  private void respondProjects(String nodes) {
    respondWith(page("projects", nodes, NO_MORE_PAGES));
  }

  private static String openProject(String id) {
    return ("{\"id\":\"%s\",\"name\":\"Proj\",\"url\":\"https://l/%s\",\"priority\":0,"
            + "\"status\":{\"name\":\"Planned\",\"type\":\"planned\"}}")
        .formatted(id, id);
  }

  private ThrowingCallable entryPoint(boolean lookup) {
    return lookup ? () -> source.findByLinks(List.of(link(LinkKind.ISSUE, "a"))) : source::listOpen;
  }

  @Test
  void readsEveryKindAndEveryIssuePage() {
    respondInitiatives(
        "{\"id\":\"i1\",\"name\":\"Init\",\"url\":\"https://l/i1\",\"status\":\"Active\"}");
    respondWithBodyContaining(
        "initiatives(first: 10)",
        page("issues", issue("a") + "," + issue("b"), pageInfo(true, "c1")));
    respondWith(page("issues", issue("c"), NO_MORE_PAGES));
    respondProjects(
        "{\"id\":\"p1\",\"name\":\"Proj\",\"url\":\"https://l/p1\",\"priority\":0,"
            + "\"status\":{\"name\":\"Planned\",\"type\":\"planned\"}}");

    OpenTaskItems result = source.listOpen();

    assertThat(result.truncated()).isFalse();
    assertThat(result.items())
        .extracting(item -> item.link().kind(), item -> item.link().externalId())
        .containsExactly(
            tuple(LinkKind.ISSUE, "a"),
            tuple(LinkKind.ISSUE, "b"),
            tuple(LinkKind.ISSUE, "c"),
            tuple(LinkKind.PROJECT, "p1"),
            tuple(LinkKind.INITIATIVE, "i1"));
    server.verify();
  }

  @Test
  void nodeRepeatedAcrossPagesIsCountedOnce() {
    respondInitiatives("");
    respondWith(page("issues", issue("a"), pageInfo(true, "c1")));
    respondWith(page("issues", issue("a"), NO_MORE_PAGES));
    respondProjects("");

    assertThat(source.listOpen().items()).hasSize(1);
  }

  @ParameterizedTest
  @ValueSource(strings = {"issues", "projects"})
  void pageCapReturnsWhatWasReadAndMarksTruncated(String cappedKind) {
    boolean issuesCapped = cappedKind.equals("issues");
    respondInitiatives("");
    if (!issuesCapped) {
      respondWith(page("issues", "", NO_MORE_PAGES));
    }
    IntStream.rangeClosed(1, LinearTaskSource.MAX_PAGES_PER_KIND)
        .forEach(number -> {
          String id = "n" + number;
          String node = issuesCapped ? issue(id) : openProject(id);
          respondWith(page(cappedKind, node, pageInfo(true, "c" + number)));
        });
    if (issuesCapped) {
      respondProjects("");
    }

    OpenTaskItems result = source.listOpen();

    assertThat(result.truncated()).isTrue();
    assertThat(result.items()).hasSize(LinearTaskSource.MAX_PAGES_PER_KIND);
    assertThat(logs.list)
        .anyMatch(
            event -> event.getFormattedMessage().contains("page cap reached for " + cappedKind));
    server.verify();
  }

  @Test
  void initiativesGraphQlErrorDegradesToIssuesAndProjectsWithoutNestedBlock() {
    respondWith(GRAPHQL_ERROR);
    server
        .expect(requestTo(URL))
        .andExpect(request -> assertThat(bodyOf(request)).doesNotContain("initiatives(first"))
        .andRespond(json(page("issues", issue("a"), NO_MORE_PAGES)));
    server
        .expect(requestTo(URL))
        .andExpect(request -> assertThat(bodyOf(request)).doesNotContain("initiatives(first"))
        .andRespond(json(page("projects", "", NO_MORE_PAGES)));

    OpenTaskItems result = source.listOpen();

    assertThat(result.items()).hasSize(1);
    assertThat(logs.list)
        .anyMatch(event -> event.getFormattedMessage().contains("initiatives not available"));
    server.verify();
  }

  static Stream<Arguments> transientErrors() {
    return Stream.of(
        Arguments.of("rate limited initiatives", RATE_LIMITED_ERROR, false),
        Arguments.of("complexity error on initiatives", COMPLEXITY_ERROR, false),
        Arguments.of("rate limited lookup", RATE_LIMITED_ERROR, true));
  }

  @ParameterizedTest(name = "{0}")
  @MethodSource("transientErrors")
  void transientErrorsPropagateAsUnavailableWithoutDegradingOrRetrying(
      String name, String errorBody, boolean lookup) {
    respondWith(errorBody);

    assertThatThrownBy(entryPoint(lookup)).isInstanceOf(LinearUnavailableException.class);
    server.verify();
  }

  @Test
  void issuesGraphQlErrorIsUnavailable() {
    respondInitiatives("");
    respondWith(GRAPHQL_ERROR);

    assertThatThrownBy(source::listOpen).isInstanceOf(LinearUnavailableException.class);
  }

  static Stream<Arguments> unmappableNodes() {
    return Stream.of(
        Arguments.of("blank title", issue("a", "\"  \"", "null"), false),
        Arguments.of("bad date", issue("a", "\"T\"", "\"not-a-date\""), false),
        Arguments.of("null node", "null", false),
        Arguments.of("null node on lookup", "null", true));
  }

  @ParameterizedTest(name = "{0}")
  @MethodSource("unmappableNodes")
  void unmappableNodeGivesCauseLessUnavailable(String name, String issueNodes, boolean lookup) {
    if (!lookup) {
      respondInitiatives("");
    }
    respondWith(page("issues", issueNodes, NO_MORE_PAGES));
    if (!lookup) {
      respondProjects("");
    }

    assertThatThrownBy(entryPoint(lookup))
        .isExactlyInstanceOf(LinearUnavailableException.class)
        .hasNoCause();
  }

  private void respondWithBodyContaining(String fragment, String body) {
    server
        .expect(requestTo(URL))
        .andExpect(request -> assertThat(bodyOf(request)).contains(fragment))
        .andRespond(json(body));
  }

  private static Link link(LinkKind kind, String id) {
    return new Link(LinkProvider.LINEAR, kind, id);
  }

  private static String project(String id) {
    return "{\"id\":\"%s\",\"name\":\"Proj\",\"url\":\"https://l/%s\",\"priority\":0,\"status\":{\"name\":\"Completed\",\"type\":\"completed\"}}"
        .formatted(id, id);
  }

  @Test
  void lookupSendsOnlyTheIdsOfEachKindAndSkipsKindsWithNone() {
    respondWithBodyContaining(
        "\"ids\":[\"a\",\"b\"]", page("issues", issue("a") + "," + issue("b"), NO_MORE_PAGES));

    List<TaskItem> found =
        source.findByLinks(List.of(link(LinkKind.ISSUE, "a"), link(LinkKind.ISSUE, "b")));

    assertThat(found).extracting(item -> item.link().externalId()).containsExactly("a", "b");
    server.verify();
  }

  @Test
  void sameIdUnderTwoKindsIsLookedUpPerKindAndKeepsItsKind() {
    respondWithBodyContaining("\"ids\":[\"x\"]", page("issues", issue("x"), NO_MORE_PAGES));
    respondWithBodyContaining("\"ids\":[\"x\"]", page("projects", project("x"), NO_MORE_PAGES));

    List<TaskItem> found =
        source.findByLinks(List.of(link(LinkKind.PROJECT, "x"), link(LinkKind.ISSUE, "x")));

    assertThat(found)
        .extracting(item -> item.link().kind(), TaskItem::statusCategory)
        .containsExactly(
            tuple(LinkKind.ISSUE, TaskStatusCategory.TODO),
            tuple(LinkKind.PROJECT, TaskStatusCategory.DONE));
    server.verify();
  }

  @Test
  void lookupOmitsIdsLinearDoesNotReturn() {
    respondWith(page("issues", issue("a"), NO_MORE_PAGES));

    List<TaskItem> found =
        source.findByLinks(List.of(link(LinkKind.ISSUE, "a"), link(LinkKind.ISSUE, "missing")));

    assertThat(found).extracting(item -> item.link().externalId()).containsExactly("a");
  }

  @Test
  void lookupFailureOfAnyKindIsUnavailableWithoutPartialList() {
    respondWith(page("issues", issue("a"), NO_MORE_PAGES));
    respondWith(GRAPHQL_ERROR);
    respondWith(GRAPHQL_ERROR);

    assertThatThrownBy(() ->
            source.findByLinks(List.of(link(LinkKind.ISSUE, "a"), link(LinkKind.PROJECT, "p"))))
        .isInstanceOf(LinearUnavailableException.class);
  }

  @Test
  void lookupRetriesWithoutNestedInitiativesWhenLinearRefusesThem() {
    respondWithBodyContaining("initiatives(first: 10)", GRAPHQL_ERROR);
    server
        .expect(requestTo(URL))
        .andExpect(request -> assertThat(bodyOf(request)).doesNotContain("initiatives(first"))
        .andRespond(json(page("issues", issue("a"), NO_MORE_PAGES)));

    List<TaskItem> found = source.findByLinks(List.of(link(LinkKind.ISSUE, "a")));

    assertThat(found).extracting(item -> item.link().externalId()).containsExactly("a");
    server.verify();
  }

  private static String bodyOf(ClientHttpRequest request) {
    return ((MockClientHttpRequest) request).getBodyAsString();
  }
}
