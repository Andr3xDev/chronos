package dev.andrex.chronos.event.application;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import dev.andrex.chronos.shared.application.NotFoundException;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class DeleteEventUseCaseTests {

  private static final UUID ID = UUID.fromString("6f1c0b2e-4a77-4d1a-9a52-0d5b8f3c1e10");

  private final EventRepository events = mock(EventRepository.class);
  private final DeleteEventUseCase useCase = new DeleteEventUseCase(events);

  @Test
  void deletesAnExistingEvent() {
    when(events.deleteById(ID)).thenReturn(true);

    assertThatCode(() -> useCase.execute(ID)).doesNotThrowAnyException();
  }

  @Test
  void rejectsAnUnknownId() {
    when(events.deleteById(ID)).thenReturn(false);

    assertThatThrownBy(() -> useCase.execute(ID)).isInstanceOf(NotFoundException.class);
  }
}
