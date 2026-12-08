package dev.andrex.chronos.config;

import java.io.IOException;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.resource.PathResourceResolver;

/**
 * Serves index.html for client-side routes so deep links survive a refresh. Backend paths and
 * missing assets (anything with a file extension) stay 404.
 */
class SpaFallbackResolver extends PathResourceResolver {

  private static final List<String> BACKEND_PREFIXES = List.of("api", "actuator");
  private static final String INDEX = "index.html";

  @Override
  protected Resource getResource(String resourcePath, Resource location) throws IOException {
    Resource requested = super.getResource(resourcePath, location);
    if (requested != null) {
      return requested;
    }
    return isClientRoute(resourcePath) ? super.getResource(INDEX, location) : null;
  }

  private static boolean isClientRoute(String resourcePath) {
    boolean backendPath =
        BACKEND_PREFIXES.stream()
            .anyMatch(
                prefix -> resourcePath.equals(prefix) || resourcePath.startsWith(prefix + "/"));
    String lastSegment = resourcePath.substring(resourcePath.lastIndexOf('/') + 1);
    return !backendPath && !lastSegment.contains(".");
  }
}
