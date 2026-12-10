package dev.andrex.chronos.event.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import dev.andrex.chronos.shared.domain.DomainValidationException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class FindFreeSlotUseCaseTests {

  private static final Instant NOW = Instant.parse("2026-12-09T10:05:00Z");

  private final EventRepository events = mock(EventRepository.class);
  private final FindFreeSlotUseCase useCase =
      new FindFreeSlotUseCase(events, Clock.fixed(NOW, ZoneOffset.UTC));

  @Test
  void queriesTheRepositoryWithNowAndTheSearchEnd() {
    var slot = useCase.execute(Duration.ofMinutes(60));

    verify(events).findOverlapping(NOW, Instant.parse("2026-12-23T11:15:00Z"));
    assertThat(slot).isPresent();
    assertThat(slot.get().start()).isEqualTo(Instant.parse("2026-12-09T10:15:00Z"));
  }

  @ParameterizedTest
  @ValueSource(longs = {0, 1441})
  void rejectsAnInvalidLengthBeforeReadingEvents(long minutes) {
    assertThatThrownBy(() -> useCase.execute(Duration.ofMinutes(minutes)))
        .isInstanceOf(DomainValidationException.class);
    verifyNoInteractions(events);
  }
}
