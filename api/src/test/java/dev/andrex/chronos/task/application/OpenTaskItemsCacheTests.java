package dev.andrex.chronos.task.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.andrex.chronos.task.domain.Link;
import dev.andrex.chronos.task.domain.TaskItem;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Collection;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;

class OpenTaskItemsCacheTests {

  private final MutableClock clock = new MutableClock();
  private final AtomicInteger calls = new AtomicInteger();
  private boolean failing;
  private Duration fetchDuration = Duration.ZERO;
  private final OpenTaskItemsCache cache =
      new OpenTaskItemsCache(
          new TaskSource() {
            @Override
            public OpenTaskItems listOpen() {
              calls.incrementAndGet();
              clock.advance(fetchDuration);
              if (failing) {
                throw new LinearUnavailableException();
              }
              return new OpenTaskItems(List.of(), false);
            }

            @Override
            public List<TaskItem> findByLinks(Collection<Link> links) {
              throw new UnsupportedOperationException();
            }
          },
          clock);

  @Test
  void withinTtlFetchesOnce() {
    cache.get(false);
    clock.advance(OpenTaskItemsCache.TTL.minusSeconds(1));
    cache.get(false);

    assertThat(calls).hasValue(1);
  }

  @Test
  void atExactlyTtlFetchesAgain() {
    cache.get(false);
    clock.advance(OpenTaskItemsCache.TTL);
    cache.get(false);

    assertThat(calls).hasValue(2);
  }

  @Test
  void refreshAfterDedupeWindowReplacesTheEntry() {
    cache.get(false);
    clock.advance(OpenTaskItemsCache.REFRESH_DEDUPE_WINDOW);

    OpenTaskItems refreshed = cache.get(true);

    assertThat(calls).hasValue(2);
    assertThat(cache.get(false)).isSameAs(refreshed);
    assertThat(calls).hasValue(2);
  }

  @Test
  void refreshUnderDedupeWindowReturnsTheEntryWithoutCalling() {
    OpenTaskItems first = cache.get(false);
    clock.advance(OpenTaskItemsCache.REFRESH_DEDUPE_WINDOW.minusMillis(1));

    assertThat(cache.get(true)).isSameAs(first);
    assertThat(calls).hasValue(1);
  }

  @Test
  void entryAgeStartsWhenTheFetchFinishes() {
    fetchDuration = OpenTaskItemsCache.REFRESH_DEDUPE_WINDOW.plusSeconds(1);
    OpenTaskItems first = cache.get(false);

    assertThat(cache.get(true)).isSameAs(first);
    assertThat(calls).hasValue(1);
  }

  @Test
  void failedFetchAfterExpiryIsNotCachedAndTheNextCallFetchesAgain() {
    OpenTaskItems first = cache.get(false);
    clock.advance(OpenTaskItemsCache.TTL);
    failing = true;
    assertThatThrownBy(() -> cache.get(false)).isInstanceOf(LinearUnavailableException.class);

    failing = false;
    OpenTaskItems next = cache.get(false);

    assertThat(calls).hasValue(3);
    assertThat(next).isNotSameAs(first);
  }

  @Test
  void failedFirstFetchLeavesNothingCached() {
    failing = true;
    assertThatThrownBy(() -> cache.get(false)).isInstanceOf(LinearUnavailableException.class);

    failing = false;
    cache.get(false);

    assertThat(calls).hasValue(2);
  }

  private static final class MutableClock extends Clock {

    private Instant now = Instant.parse("2026-12-09T12:00:00Z");

    void advance(Duration duration) {
      now = now.plus(duration);
    }

    @Override
    public ZoneId getZone() {
      return ZoneOffset.UTC;
    }

    @Override
    public Clock withZone(ZoneId zone) {
      return this;
    }

    @Override
    public Instant instant() {
      return now;
    }
  }
}
