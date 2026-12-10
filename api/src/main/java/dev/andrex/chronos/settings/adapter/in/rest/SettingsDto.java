package dev.andrex.chronos.settings.adapter.in.rest;

import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.settings.domain.EventTypeStyle;
import dev.andrex.chronos.settings.domain.Settings;
import dev.andrex.chronos.settings.domain.enums.BlockColor;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.Map;
import java.util.stream.Collectors;

/** Colors travel as design tokens; {@code customName} null means no custom name. */
public record SettingsDto(
    @NotNull Map<EventType, @NotNull @Valid EventTypeStyleDto> eventTypes,
    @NotNull String linkedColor,
    @NotNull Map<String, @NotNull String> labelColors) {

  public record EventTypeStyleDto(@NotNull String color, String customName) {}

  static SettingsDto from(Settings settings) {
    return new SettingsDto(
        settings.eventTypes().entrySet().stream()
            .collect(
                Collectors.toMap(
                    Map.Entry::getKey,
                    entry ->
                        new EventTypeStyleDto(
                            entry.getValue().color().token(), entry.getValue().customName()))),
        settings.linkedColor().token(),
        settings.labelColors().entrySet().stream()
            .collect(Collectors.toMap(Map.Entry::getKey, entry -> entry.getValue().token())));
  }

  Settings toDomain() {
    return new Settings(
        eventTypes.entrySet().stream()
            .collect(
                Collectors.toMap(
                    Map.Entry::getKey,
                    entry ->
                        new EventTypeStyle(
                            BlockColor.fromToken(entry.getValue().color()),
                            entry.getValue().customName()))),
        BlockColor.fromToken(linkedColor),
        labelColors.entrySet().stream()
            .collect(
                Collectors.toMap(
                    Map.Entry::getKey, entry -> BlockColor.fromToken(entry.getValue()))));
  }
}
