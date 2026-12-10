package dev.andrex.chronos.settings.adapter.out.mongo;

import dev.andrex.chronos.settings.application.SettingsRepository;
import dev.andrex.chronos.settings.domain.Settings;
import java.util.Optional;
import org.springframework.stereotype.Component;

@Component
class SettingsMongoAdapter implements SettingsRepository {

  static final String DOCUMENT_ID = "settings";

  private final SettingsMongoRepository repository;

  SettingsMongoAdapter(SettingsMongoRepository repository) {
    this.repository = repository;
  }

  @Override
  public Optional<Settings> find() {
    return repository.findById(DOCUMENT_ID).map(SettingsDocument::toSettings);
  }

  @Override
  public void save(Settings settings) {
    repository.save(SettingsDocument.from(DOCUMENT_ID, settings));
  }
}
