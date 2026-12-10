package dev.andrex.chronos.event.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import dev.andrex.chronos.event.domain.Event;
import dev.andrex.chronos.event.domain.enums.EventSource;
import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.shared.application.ConflictException;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CreateEventUseCaseTests {

  private static final UUID ID = UUID.fromString("6f1c0b2e-4a77-4d1a-9a52-0d5b8f3c1e10");
  private static final EventDetails DETAILS =
      new EventDetails(
          "Standup",
          EventType.MEETING,
          Instant.parse("2026-12-09T15:00:00Z"),
          Instant.parse("2026-12-09T16:00:00Z"),
          List.of());

  private final EventRepository events = mock(EventRepository.class);
  private final CreateEventUseCase useCase = new CreateEventUseCase(events);

  @Test
  void insertsAChronosEventWithTheGivenId() {
    Event created = useCase.execute(ID, DETAILS);

    assertThat(created.id()).isEqualTo(ID);
    assertThat(created.source()).isEqualTo(EventSource.CHRONOS);
    verify(events).insert(created);
  }

  @Test
  void letsTheDuplicateIdConflictPropagate() {
    doThrow(new ConflictException("duplicate")).when(events).insert(any());

    assertThatThrownBy(() -> useCase.execute(ID, DETAILS)).isInstanceOf(ConflictException.class);
  }
}
