package dev.andrex.chronos.settings.application;

import dev.andrex.chronos.settings.domain.Settings;
import org.springframework.stereotype.Service;

@Service
public class SaveSettingsUseCase {

  private final SettingsRepository settings;

  public SaveSettingsUseCase(SettingsRepository settings) {
    this.settings = settings;
  }

  public Settings execute(Settings newSettings) {
    settings.save(newSettings);
    return newSettings;
  }
}
