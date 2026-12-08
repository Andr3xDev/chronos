package dev.andrex.chronos.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;

class SpaFallbackResolverTests {

  private final SpaFallbackResolver resolver = new SpaFallbackResolver();

  private Resource location;

  @BeforeEach
  void createStaticLocation(@TempDir Path staticDir) throws IOException {
    Files.writeString(staticDir.resolve("index.html"), "index");
    Files.writeString(staticDir.resolve("main.js"), "main");
    location = new FileSystemResource(staticDir + "/");
  }

  @ParameterizedTest
  @ValueSource(strings = {"", "calendar", "settings", "customize", "calendar/2026-12-08"})
  void clientRoutesServeIndex(String path) throws IOException {
    assertThat(resolver.getResource(path, location).getFilename()).isEqualTo("index.html");
  }

  @ParameterizedTest
  @ValueSource(strings = {"index.html", "main.js"})
  void existingAssetsAreServed(String path) throws IOException {
    assertThat(resolver.getResource(path, location).getFilename()).isEqualTo(path);
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "missing.js",
        "assets/logo.png",
        "api",
        "api/events",
        "actuator",
        "actuator/unknown"
      })
  void missingAssetsAndBackendPathsAreNotFound(String path) throws IOException {
    assertThat(resolver.getResource(path, location)).isNull();
  }
}
