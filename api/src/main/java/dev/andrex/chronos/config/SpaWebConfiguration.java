package dev.andrex.chronos.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
class SpaWebConfiguration implements WebMvcConfigurer {

  @Override
  public void addResourceHandlers(ResourceHandlerRegistry registry) {
    registry
        .addResourceHandler("/**")
        .addResourceLocations("classpath:/static/")
        // A stale index.html would point at bundles removed by an upgrade. Reproducible builds give
        // every file the same fixed Last-Modified, so it cannot validate anything: send no
        // validator.
        .setCacheControl(CacheControl.noCache())
        .setUseLastModified(false)
        .resourceChain(false)
        .addResolver(new SpaFallbackResolver());
  }
}
