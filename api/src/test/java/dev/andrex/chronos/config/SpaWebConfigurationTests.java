package dev.andrex.chronos.config;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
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
