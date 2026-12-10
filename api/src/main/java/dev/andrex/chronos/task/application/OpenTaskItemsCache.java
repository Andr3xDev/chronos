package dev.andrex.chronos.task.application;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.springframework.stereotype.Component;

/** In-memory cache of the last open items; nothing is persisted. */
@Component
public class OpenTaskItemsCache {

  static final Duration TTL = Duration.ofMinutes(4);
  static final Duration REFRESH_DEDUPE_WINDOW = Duration.ofSeconds(10);

  private final TaskSource source;
  private final Clock clock;
  private OpenTaskItems entry;
  private Instant fetchedAt;

  public OpenTaskItemsCache(TaskSource source, Clock clock) {
    this.source = source;
    this.clock = clock;
  }

  /**
   * The source call runs inside the lock on purpose: concurrent callers wait for the one in-flight
   * fetch and then read the fresh entry, so two requests never fetch twice. Readers wait behind a
   * slow fetch, which is acceptable for one user. A failed fetch leaves the previous entry as is.
   */
  public synchronized OpenTaskItems get(boolean refresh) {
    Instant now = clock.instant();
    if (entry != null) {
      Duration reuseWindow = refresh ? REFRESH_DEDUPE_WINDOW : TTL;
      if (Duration.between(fetchedAt, now).compareTo(reuseWindow) < 0) {
        return entry;
      }
    }
    entry = source.listOpen();
    // Stamped after the fetch so a slow fetch does not shorten the entry's life.
    fetchedAt = clock.instant();
    return entry;
  }
}
