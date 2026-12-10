package dev.andrex.chronos.event.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import dev.andrex.chronos.event.domain.Event;
import dev.andrex.chronos.shared.domain.DomainValidationException;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class FindEventsInRangeUseCaseTests {

  private static final Instant FROM = Instant.parse("2026-12-08T05:00:00Z");
  private static final Instant TO = Instant.parse("2026-12-15T05:00:00Z");

  private final EventRepository events = mock(EventRepository.class);
  private final FindEventsInRangeUseCase useCase = new FindEventsInRangeUseCase(events);

  @Test
  void returnsTheOverlappingEvents() {
    List<Event> found = List.of(mock(Event.class));
    when(events.findOverlapping(FROM, TO)).thenReturn(found);

    assertThat(useCase.execute(FROM, TO)).isSameAs(found);
  }

  @Test
  void rejectsFromNotBeforeTo() {
    assertThatThrownBy(() -> useCase.execute(TO, FROM))
        .isInstanceOf(DomainValidationException.class);
    assertThatThrownBy(() -> useCase.execute(FROM, FROM))
        .isInstanceOf(DomainValidationException.class);
    verifyNoInteractions(events);
  }
}
