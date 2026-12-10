package dev.andrex.chronos.task.adapter.out.linear;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import dev.andrex.chronos.task.adapter.out.linear.LinearConnectionAdapter.ViewerData;
import dev.andrex.chronos.task.application.LinearNotConnectedException;
import dev.andrex.chronos.task.application.LinearUnavailableException;
import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Named;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.client.ResponseCreator;
import org.springframework.web.client.RestClient;

class LinearClientTests {

  private static final String URL = "https://linear.test/graphql";
  private static final String FAKE_KEY = "lin_api_fake_key_123";
  private static final String QUERY = "query { viewer { id } }";
  private static final String OK_BODY = "{\"data\":{\"viewer\":{\"id\":\"u1\"}}}";
  private static final String AUTH_ERROR_BODY =
      "{\"errors\":[{\"message\":\"x\",\"extensions\":{\"type\":\"authentication error\"}}]}";
  private static final String RATE_LIMIT_BODY =
      "{\"errors\":[{\"message\":\"x\",\"extensions\":{\"type\":\"ratelimited\",\"code\":\"RATELIMITED\"}}]}";

  private final ListAppender<ILoggingEvent> logs = new ListAppender<>();
  private final Logger clientLogger = (Logger) LoggerFactory.getLogger(LinearClient.class);

  @BeforeEach
  void captureLogs() {
    logs.start();
    clientLogger.addAppender(logs);
  }

  @AfterEach
  void releaseLogs() {
    clientLogger.detachAppender(logs);
  }

  private MockRestServiceServer server;

  private LinearClient clientWithKey(String key) {
    RestClient.Builder builder = RestClient.builder().baseUrl(URL);
    server = MockRestServiceServer.bindTo(builder).build();
    return new LinearClient(
        builder.build(),
        new LinearProperties(URL, key, Duration.ofSeconds(1), Duration.ofSeconds(1)));
  }

  private ViewerData call(LinearClient client) {
    return client.execute(QUERY, Map.of(), ViewerData.class);
  }

  private void respondWith(ResponseCreator response) {
    server.expect(requestTo(URL)).andExpect(method(HttpMethod.POST)).andRespond(response);
  }

  private static ResponseCreator json(HttpStatus status, String body) {
    return withStatus(status).contentType(MediaType.APPLICATION_JSON).body(body);
  }

  @ParameterizedTest
  @NullSource
  @ValueSource(strings = {"", "  \n"})
  void missingOrBlankKeyIsNotConnectedWithoutAnyRequest(String key) {
    LinearClient client = clientWithKey(key);

    assertThatThrownBy(() -> call(client)).isInstanceOf(LinearNotConnectedException.class);

    server.verify();
  }

  @Test
  void sendsTheTrimmedKeyRawInTheAuthorizationHeader() {
    LinearClient client = clientWithKey(FAKE_KEY + "\n");
    server
        .expect(requestTo(URL))
        .andExpect(header("Authorization", FAKE_KEY))
        .andRespond(withSuccess(OK_BODY, MediaType.APPLICATION_JSON));

    assertThat(call(client).viewer().id()).isEqualTo("u1");
    server.verify();
  }

  private static Arguments named(String name, ResponseCreator response) {
    return Arguments.of(Named.of(name, response));
  }

  static Stream<Arguments> rejections() {
    return Stream.of(
        named("401", withStatus(HttpStatus.UNAUTHORIZED)),
        named("403", withStatus(HttpStatus.FORBIDDEN)),
        named("400 authentication error", json(HttpStatus.BAD_REQUEST, AUTH_ERROR_BODY)),
        named("200 authentication error", json(HttpStatus.OK, AUTH_ERROR_BODY)));
  }

  static Stream<Arguments> unavailableFailures() {
    return Stream.of(
        named("400 ratelimited", json(HttpStatus.BAD_REQUEST, RATE_LIMIT_BODY)),
        named("400 not json", json(HttpStatus.BAD_REQUEST, "not json")),
        named("429", withStatus(HttpStatus.TOO_MANY_REQUESTS)),
        named("503", withStatus(HttpStatus.SERVICE_UNAVAILABLE)),
        named("I/O", withException(new IOException("timeout"))),
        named(
            "unexpected runtime error",
            request -> {
              throw new IllegalStateException("boom");
            }),
        named("200 ratelimited", json(HttpStatus.OK, RATE_LIMIT_BODY)),
        named("200 null data", json(HttpStatus.OK, "{\"data\":null}")),
        named("200 not json", json(HttpStatus.OK, "not json")));
  }

  @ParameterizedTest
  @MethodSource("rejections")
  void rejectedKeyIsNotConnected(ResponseCreator rejection) {
    LinearClient client = clientWithKey(FAKE_KEY);
    respondWith(rejection);

    assertThatThrownBy(() -> call(client)).isInstanceOf(LinearNotConnectedException.class);
  }

  @ParameterizedTest
  @MethodSource("unavailableFailures")
  void failuresThatAreNotARejectedKeyAreUnavailable(ResponseCreator failure) {
    LinearClient client = clientWithKey(FAKE_KEY);
    respondWith(failure);

    assertThatThrownBy(() -> call(client))
        .isInstanceOf(LinearUnavailableException.class)
        .hasNoCause();
  }

  @Test
  void aKeyTheJdkRejectsAsAHeaderValueLeaksNothing() {
    String key = "ab\ncd" + FAKE_KEY;
    JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory();
    requestFactory.setReadTimeout(Duration.ofSeconds(1));
    RestClient realClient =
        RestClient.builder()
            .baseUrl("http://localhost:1/graphql")
            .requestFactory(requestFactory)
            .build();
    LinearClient client =
        new LinearClient(
            realClient,
            new LinearProperties(URL, key, Duration.ofSeconds(1), Duration.ofSeconds(1)));

    assertThatThrownBy(() -> call(client))
        .isInstanceOf(LinearUnavailableException.class)
        .hasNoCause()
        .message()
        .doesNotContain(FAKE_KEY);
    assertThat(logs.list).isNotEmpty();
    assertThat(logs.list)
        .allSatisfy(event -> {
          assertThat(event.getFormattedMessage()).doesNotContain(FAKE_KEY);
          assertThat(event.getThrowableProxy()).isNull();
        });
  }

  @Test
  void graphQlErrorsThatAreNotAuthenticationHaveTheirOwnSubtype() {
    for (HttpStatus status : List.of(HttpStatus.OK, HttpStatus.BAD_REQUEST)) {
      LinearClient client = clientWithKey(FAKE_KEY);
      respondWith(json(status, RATE_LIMIT_BODY));

      assertThatThrownBy(() -> call(client)).isInstanceOf(LinearGraphQlException.class);
    }
  }

  @Test
  void aFailingCallLeaksNeitherTheKeyNorTheHeaderValue() {
    LinearClient client = clientWithKey(FAKE_KEY + "\n");
    respondWith(request -> {
      throw new IllegalStateException("echoed " + FAKE_KEY + " and Authorization: " + FAKE_KEY);
    });

    assertThatThrownBy(() -> call(client))
        .isInstanceOf(LinearUnavailableException.class)
        .hasNoCause()
        .message()
        .doesNotContain(FAKE_KEY);
    assertThat(logs.list).isNotEmpty();
    assertThat(logs.list)
        .allSatisfy(event -> {
          assertThat(event.getFormattedMessage()).doesNotContain(FAKE_KEY);
          assertThat(event.getThrowableProxy()).isNull();
          assertThat(event.getArgumentArray()).doesNotContain(FAKE_KEY);
        });
  }
}
