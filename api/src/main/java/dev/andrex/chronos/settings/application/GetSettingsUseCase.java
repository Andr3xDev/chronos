package dev.andrex.chronos.settings.application;

import dev.andrex.chronos.settings.domain.Settings;
import org.springframework.stereotype.Service;

@Service
public class GetSettingsUseCase {

  private final SettingsRepository settings;

  public GetSettingsUseCase(SettingsRepository settings) {
    this.settings = settings;
  }

  public Settings execute() {
    return settings.find().orElseGet(Settings::defaults);
  }
}
