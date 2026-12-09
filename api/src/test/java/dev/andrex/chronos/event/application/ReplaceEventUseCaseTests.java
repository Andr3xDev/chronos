package dev.andrex.chronos.event.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import dev.andrex.chronos.event.domain.Event;
import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.shared.application.NotFoundException;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ReplaceEventUseCaseTests {

  private static final UUID ID = UUID.fromString("6f1c0b2e-4a77-4d1a-9a52-0d5b8f3c1e10");
  private static final Instant START = Instant.parse("2026-12-09T15:00:00Z");
  private static final Instant END = Instant.parse("2026-12-09T16:00:00Z");

  private final EventRepository events = mock(EventRepository.class);
  private final ReplaceEventUseCase useCase = new ReplaceEventUseCase(events);

  @Test
  void savesTheEditedEventKeepingIdAndSource() {
    Event stored = Event.create(ID, "Standup", EventType.MEETING, START, END, List.of());
    when(events.findById(ID)).thenReturn(Optional.of(stored));

    Event replaced =
        useCase.execute(ID, new EventDetails("Retro", EventType.EVENT, START, END, List.of()));

    assertThat(replaced.id()).isEqualTo(ID);
    assertThat(replaced.source()).isEqualTo(stored.source());
    assertThat(replaced.title()).isEqualTo("Retro");
    verify(events).save(replaced);
  }

  @Test
  void rejectsAnUnknownId() {
    when(events.findById(ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() ->
            useCase.execute(ID, new EventDetails("Retro", EventType.EVENT, START, END, List.of())))
        .isInstanceOf(NotFoundException.class);
    verify(events, never()).save(any());
  }
}
