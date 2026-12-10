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
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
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

  private void respondWith(String body) {
    respondWith(withStatus(HttpStatus.OK).contentType(MediaType.APPLICATION_JSON).body(body));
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

  @Test
  void readsEveryKindAndEveryIssuePage() {
    respondInitiatives(
        "{\"id\":\"i1\",\"name\":\"Init\",\"url\":\"https://l/i1\",\"status\":\"Active\"}");
    respondWith(page("issues", issue("a") + "," + issue("b"), pageInfo(true, "c1")));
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

  @Test
  void pageCapReturnsWhatWasReadAndMarksTruncated() {
    respondInitiatives("");
    IntStream.rangeClosed(1, LinearTaskSource.MAX_PAGES_PER_KIND)
        .forEach(number ->
            respondWith(page("issues", issue("n" + number), pageInfo(true, "c" + number))));
    respondProjects("");

    OpenTaskItems result = source.listOpen();

    assertThat(result.truncated()).isTrue();
    assertThat(result.items()).hasSize(LinearTaskSource.MAX_PAGES_PER_KIND);
    assertThat(logs.list)
        .anyMatch(event -> event.getFormattedMessage().contains("page cap reached for issues"));
    server.verify();
  }

  @Test
  void initiativesGraphQlErrorDegradesToIssuesAndProjectsWithoutNestedBlock() {
    respondWith(
        withStatus(HttpStatus.OK).contentType(MediaType.APPLICATION_JSON).body(GRAPHQL_ERROR));
    server
        .expect(requestTo(URL))
        .andExpect(request -> assertThat(bodyOf(request)).doesNotContain("initiatives(first"))
        .andRespond(
            withStatus(HttpStatus.OK)
                .contentType(MediaType.APPLICATION_JSON)
                .body(page("issues", issue("a"), NO_MORE_PAGES)));
    server
        .expect(requestTo(URL))
        .andExpect(request -> assertThat(bodyOf(request)).doesNotContain("initiatives(first"))
        .andRespond(
            withStatus(HttpStatus.OK)
                .contentType(MediaType.APPLICATION_JSON)
                .body(page("projects", "", NO_MORE_PAGES)));

    OpenTaskItems result = source.listOpen();

    assertThat(result.items()).hasSize(1);
    assertThat(logs.list)
        .anyMatch(event -> event.getFormattedMessage().contains("initiatives not available"));
    server.verify();
  }

  @Test
  void rateLimitedInitiativesPropagateAsUnavailableInsteadOfDegrading() {
    respondWith(
        withStatus(HttpStatus.OK)
            .contentType(MediaType.APPLICATION_JSON)
            .body(
                "{\"errors\":[{\"message\":\"x\","
                    + "\"extensions\":{\"type\":\"Ratelimited\",\"code\":\"RATELIMITED\"}}]}"));

    assertThatThrownBy(source::listOpen).isInstanceOf(LinearUnavailableException.class);
    server.verify();
  }

  @Test
  void complexityErrorOnInitiativesPropagatesAsUnavailable() {
    respondWith(
        withStatus(HttpStatus.OK)
            .contentType(MediaType.APPLICATION_JSON)
            .body(
                "{\"errors\":[{\"message\":\"x\","
                    + "\"extensions\":{\"type\":\"query complexity too high\"}}]}"));

    assertThatThrownBy(source::listOpen).isInstanceOf(LinearUnavailableException.class);
    server.verify();
  }

  @Test
  void nestedInitiativesBlockIsSentOnTheNormalPath() {
    respondInitiatives("");
    server
        .expect(requestTo(URL))
        .andExpect(request -> assertThat(bodyOf(request)).contains("initiatives(first: 10)"))
        .andRespond(
            withStatus(HttpStatus.OK)
                .contentType(MediaType.APPLICATION_JSON)
                .body(page("issues", "", NO_MORE_PAGES)));
    server
        .expect(requestTo(URL))
        .andExpect(request -> assertThat(bodyOf(request)).contains("initiatives(first: 10)"))
        .andRespond(
            withStatus(HttpStatus.OK)
                .contentType(MediaType.APPLICATION_JSON)
                .body(page("projects", "", NO_MORE_PAGES)));

    source.listOpen();

    server.verify();
  }

  @Test
  void projectPageCapMarksTruncated() {
    respondInitiatives("");
    respondWith(page("issues", "", NO_MORE_PAGES));
    IntStream.rangeClosed(1, LinearTaskSource.MAX_PAGES_PER_KIND)
        .forEach(number ->
            respondWith(
                page(
                    "projects",
                    "{\"id\":\"p%d\",\"name\":\"P\",\"url\":\"https://l/p\",\"priority\":0,"
                            .formatted(number)
                        + "\"status\":{\"name\":\"Planned\",\"type\":\"planned\"}}",
                    pageInfo(true, "c" + number))));

    assertThat(source.listOpen().truncated()).isTrue();
    server.verify();
  }

  @Test
  void issuesGraphQlErrorIsUnavailable() {
    respondInitiatives("");
    respondWith(
        withStatus(HttpStatus.OK).contentType(MediaType.APPLICATION_JSON).body(GRAPHQL_ERROR));

    assertThatThrownBy(source::listOpen).isInstanceOf(LinearUnavailableException.class);
  }

  @Test
  void blankTitleGivesCauseLessUnavailable() {
    respondInitiatives("");
    respondWith(page("issues", issue("a", "\"  \"", "null"), NO_MORE_PAGES));
    respondProjects("");

    assertThatThrownBy(source::listOpen)
        .isExactlyInstanceOf(LinearUnavailableException.class)
        .hasNoCause();
  }

  @Test
  void badDateGivesCauseLessUnavailable() {
    respondInitiatives("");
    respondWith(page("issues", issue("a", "\"T\"", "\"not-a-date\""), NO_MORE_PAGES));
    respondProjects("");

    assertThatThrownBy(source::listOpen)
        .isExactlyInstanceOf(LinearUnavailableException.class)
        .hasNoCause();
  }

  @Test
  void nullNodeGivesCauseLessUnavailable() {
    respondInitiatives("");
    respondWith(page("issues", "null", NO_MORE_PAGES));

    assertThatThrownBy(source::listOpen)
        .isExactlyInstanceOf(LinearUnavailableException.class)
        .hasNoCause();
  }

  private void respondWithBodyContaining(String fragment, String body) {
    server
        .expect(requestTo(URL))
        .andExpect(request -> assertThat(bodyOf(request)).contains(fragment))
        .andRespond(withStatus(HttpStatus.OK).contentType(MediaType.APPLICATION_JSON).body(body));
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
    respondWith(
        withStatus(HttpStatus.OK).contentType(MediaType.APPLICATION_JSON).body(GRAPHQL_ERROR));
    respondWith(
        withStatus(HttpStatus.OK).contentType(MediaType.APPLICATION_JSON).body(GRAPHQL_ERROR));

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
        .andRespond(
            withStatus(HttpStatus.OK)
                .contentType(MediaType.APPLICATION_JSON)
                .body(page("issues", issue("a"), NO_MORE_PAGES)));

    List<TaskItem> found = source.findByLinks(List.of(link(LinkKind.ISSUE, "a")));

    assertThat(found).extracting(item -> item.link().externalId()).containsExactly("a");
    server.verify();
  }

  @Test
  void lookupDoesNotRetryTransientErrors() {
    respondWith(
        withStatus(HttpStatus.OK)
            .contentType(MediaType.APPLICATION_JSON)
            .body(
                "{\"errors\":[{\"message\":\"x\","
                    + "\"extensions\":{\"type\":\"Ratelimited\",\"code\":\"RATELIMITED\"}}]}"));

    assertThatThrownBy(() -> source.findByLinks(List.of(link(LinkKind.ISSUE, "a"))))
        .isInstanceOf(LinearUnavailableException.class);
    server.verify();
  }

  @Test
  void lookupMappingFailureGivesCauseLessUnavailable() {
    respondWith(page("issues", "null", NO_MORE_PAGES));

    assertThatThrownBy(() -> source.findByLinks(List.of(link(LinkKind.ISSUE, "a"))))
        .isExactlyInstanceOf(LinearUnavailableException.class)
        .hasNoCause();
  }

  private static String bodyOf(ClientHttpRequest request) {
    return ((MockClientHttpRequest) request).getBodyAsString();
  }
}
