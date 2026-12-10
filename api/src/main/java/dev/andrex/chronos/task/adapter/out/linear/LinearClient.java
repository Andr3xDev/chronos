package dev.andrex.chronos.task.adapter.out.linear;

import dev.andrex.chronos.task.application.LinearNotConnectedException;
import dev.andrex.chronos.task.application.LinearUnavailableException;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.ResolvableType;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * The only class that sees the Linear key. Every failure is classified here, in one place, into
 * not-connected or unavailable, with fixed messages and no cause so the key and request details
 * never reach logs or responses.
 */
@Component
class LinearClient {

  private static final Logger LOG = LoggerFactory.getLogger(LinearClient.class);
  private static final int HTTP_OK = 200;
  private static final int HTTP_BAD_REQUEST = 400;
  private static final int HTTP_UNAUTHORIZED = 401;
  private static final int HTTP_FORBIDDEN = 403;
  private static final String AUTHENTICATION = "authentication";

  private final RestClient restClient;
  private final LinearProperties properties;

  LinearClient(RestClient linearRestClient, LinearProperties properties) {
    this.restClient = linearRestClient;
    this.properties = properties;
  }

  <T> T execute(String query, Map<String, Object> variables, Class<T> type) {
    String key = properties.apiKey() == null ? "" : properties.apiKey().strip();
    if (key.isEmpty()) {
      throw new LinearNotConnectedException();
    }
    try {
      return classify(send(key, query, variables, type), type);
    } catch (LinearNotConnectedException | LinearUnavailableException exception) {
      throw exception;
    } catch (RuntimeException exception) {
      // Only the class name: the message of an HTTP failure can echo request headers.
      throw unavailable(exception.getClass().getName(), null);
    }
  }

  private <T> Reply send(String key, String query, Map<String, Object> variables, Class<T> type) {
    return restClient
        .post()
        .header(HttpHeaders.AUTHORIZATION, key)
        .contentType(MediaType.APPLICATION_JSON)
        .body(Map.of("query", query, "variables", variables))
        .exchange((request, response) -> {
          int status = response.getStatusCode().value();
          if (status != HTTP_OK && status != HTTP_BAD_REQUEST) {
            return new Reply(status, null);
          }
          Class<?> dataType = status == HTTP_OK ? type : Object.class;
          ParameterizedTypeReference<GraphQlResponse<?>> responseType =
              ParameterizedTypeReference.forType(
                  ResolvableType.forClassWithGenerics(GraphQlResponse.class, dataType).getType());
          try {
            return new Reply(status, response.bodyTo(responseType));
          } catch (RuntimeException unparsable) {
            return new Reply(status, null);
          }
        });
  }

  private <T> T classify(Reply reply, Class<T> type) {
    int status = reply.status();
    if (status == HTTP_UNAUTHORIZED || status == HTTP_FORBIDDEN) {
      throw new LinearNotConnectedException();
    }
    if (status != HTTP_OK && status != HTTP_BAD_REQUEST) {
      throw unavailable("status " + status, null);
    }
    GraphQlResponse<?> body = reply.body();
    List<GraphQlResponse.Error> errors =
        body == null || body.errors() == null ? List.of() : body.errors();
    if (errors.stream().anyMatch(LinearClient::isAuthenticationError)) {
      throw new LinearNotConnectedException();
    }
    if (!errors.isEmpty()) {
      String errorType = errorType(errors.get(0));
      logFailure("status " + status, errorType);
      throw new LinearGraphQlException(errorType);
    }
    if (status == HTTP_BAD_REQUEST || body == null || body.data() == null) {
      throw unavailable("status " + status, null);
    }
    return type.cast(body.data());
  }

  private static boolean isAuthenticationError(GraphQlResponse.Error error) {
    if (error == null || error.extensions() == null) {
      return false;
    }
    return error.extensions().entrySet().stream()
        .filter(entry -> "type".equals(entry.getKey()) || "code".equals(entry.getKey()))
        .anyMatch(entry ->
            entry.getValue() instanceof String text
                && text.toLowerCase(Locale.ROOT).contains(AUTHENTICATION));
  }

  private static String errorType(GraphQlResponse.Error error) {
    if (error == null || error.extensions() == null) {
      return null;
    }
    // Linear documents the rate-limit marker as extensions.code, so fall back to it.
    if (error.extensions().get("type") instanceof String type) {
      return type;
    }
    return error.extensions().get("code") instanceof String code ? code : null;
  }

  private static LinearUnavailableException unavailable(String reason, String errorType) {
    logFailure(reason, errorType);
    return new LinearUnavailableException();
  }

  private static void logFailure(String reason, String errorType) {
    LOG.warn(
        "Linear request failed: {}, errorType={}", reason, errorType == null ? "none" : errorType);
  }

  private record Reply(int status, GraphQlResponse<?> body) {}
}
