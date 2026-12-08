package dev.andrex.chronos.config;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = {"spring.mongodb.username=test", "spring.mongodb.password=test"})
@AutoConfigureMockMvc
class SpaWebConfigurationTests {

  @Autowired private MockMvc mockMvc;

  @Test
  void clientRouteServesIndex() throws Exception {
    mockMvc
        .perform(get("/calendar"))
        .andExpect(status().isOk())
        .andExpect(content().string(org.hamcrest.Matchers.containsString("chronos-test-index")));
  }

  @ParameterizedTest
  @ValueSource(strings = {"/index.html", "/calendar"})
  void indexIsNeverServedFromAStaleCache(String path) throws Exception {
    mockMvc
        .perform(get(path))
        .andExpect(status().isOk())
        .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-cache"))
        .andExpect(header().doesNotExist(HttpHeaders.LAST_MODIFIED));
    // Fixed far-future date: any validator-based 304 would reuse an outdated index.html.
    mockMvc
        .perform(get(path).header(HttpHeaders.IF_MODIFIED_SINCE, "Fri, 01 Jan 2100 00:00:00 GMT"))
        .andExpect(status().isOk());
  }

  @ParameterizedTest
  @ValueSource(strings = {"/api/x", "/actuator/x", "/missing.js"})
  void backendPathsAndMissingAssetsStay404(String path) throws Exception {
    mockMvc.perform(get(path)).andExpect(status().isNotFound());
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "/../application.properties",
        "/%2e%2e/application.properties",
        "/..%2fapplication.properties",
        "/%2e%2e%2fapplication.properties"
      })
  void traversalNeverServesContentOutsideStaticLocation(String path) throws Exception {
    mockMvc
        .perform(get(path))
        .andExpect(
            content()
                .string(
                    org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("spring."))));
  }
}
