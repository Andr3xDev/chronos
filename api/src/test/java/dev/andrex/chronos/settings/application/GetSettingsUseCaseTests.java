package dev.andrex.chronos.settings.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import dev.andrex.chronos.settings.domain.Settings;
import dev.andrex.chronos.settings.domain.enums.BlockColor;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class GetSettingsUseCaseTests {

  private final SettingsRepository repository = mock(SettingsRepository.class);
  private final GetSettingsUseCase useCase = new GetSettingsUseCase(repository);

  @Test
  void returnsDefaultsWhenNothingIsSaved() {
    when(repository.find()).thenReturn(Optional.empty());

    assertThat(useCase.execute()).isEqualTo(Settings.defaults());
  }

  @Test
  void returnsTheStoredSettingsAsIs() {
    Settings defaults = Settings.defaults();
    Settings stored =
        new Settings(
            defaults.eventTypes(),
            defaults.linkedColor(),
            Map.of("label-1", BlockColor.CATEGORY_PINK));
    when(repository.find()).thenReturn(Optional.of(stored));

    assertThat(useCase.execute()).isSameAs(stored);
  }
}
