package dev.andrex.chronos.settings.adapter.in.rest;

import dev.andrex.chronos.settings.application.GetSettingsUseCase;
import dev.andrex.chronos.settings.application.SaveSettingsUseCase;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {

  private final GetSettingsUseCase getSettings;
  private final SaveSettingsUseCase saveSettings;

  public SettingsController(GetSettingsUseCase getSettings, SaveSettingsUseCase saveSettings) {
    this.getSettings = getSettings;
    this.saveSettings = saveSettings;
  }

  @GetMapping
  SettingsDto get() {
    return SettingsDto.from(getSettings.execute());
  }

  @PutMapping
  SettingsDto save(@Valid @RequestBody SettingsDto request) {
    return SettingsDto.from(saveSettings.execute(request.toDomain()));
  }
}
