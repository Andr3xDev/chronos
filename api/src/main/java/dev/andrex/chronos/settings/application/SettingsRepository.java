package dev.andrex.chronos.settings.application;

import dev.andrex.chronos.settings.domain.Settings;
import java.util.Optional;

public interface SettingsRepository {

  Optional<Settings> find();

  /** Replaces the stored settings, creating them when none exist. */
  void save(Settings settings);
}
