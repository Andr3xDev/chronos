package dev.andrex.chronos.task.adapter.out.linear;

import java.net.http.HttpClient;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

@Configuration
@EnableConfigurationProperties(LinearProperties.class)
class LinearConfiguration {

  @Bean
  RestClient linearRestClient(LinearProperties properties) {
    HttpClient httpClient =
        HttpClient.newBuilder().connectTimeout(properties.connectTimeout()).build();
    JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
    // shortcut: maps to HttpRequest.timeout, which bounds waiting for the response headers, not the
    // body stream; Linear bodies are small, add a body deadline if that changes.
    requestFactory.setReadTimeout(properties.readTimeout());
    return RestClient.builder().baseUrl(properties.url()).requestFactory(requestFactory).build();
  }
}
