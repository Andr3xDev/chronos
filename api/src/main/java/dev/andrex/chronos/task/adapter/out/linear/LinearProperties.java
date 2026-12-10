package dev.andrex.chronos.task.adapter.out.linear;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties("linear")
record LinearProperties(
    @DefaultValue("https://api.linear.app/graphql") String url,
    String apiKey,
    @DefaultValue("3s") Duration connectTimeout,
    @DefaultValue("15s") Duration readTimeout) {

  /** Omits the key so logging the properties cannot leak it. */
  @Override
  public String toString() {
    return "LinearProperties[url=" + url + "]";
  }
}
