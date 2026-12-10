package dev.andrex.chronos.settings.adapter.out.mongo;

import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.settings.domain.Settings;
import dev.andrex.chronos.settings.domain.enums.BlockColor;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

/** Keys are {@code EventType.name()}; colors are stored as design tokens. */
@Document("settings")
record SettingsDocument(
    @Id String id,
    Map<String, EventTypeStyleDocument> eventTypes,
    String linkedColor,
    Map<String, String> labelColors) {

  static SettingsDocument from(String id, Settings settings) {
    return new SettingsDocument(
        id,
        settings.eventTypes().entrySet().stream()
            .collect(
                Collectors.toMap(
                    entry -> entry.getKey().name(),
                    entry -> EventTypeStyleDocument.from(entry.getValue()))),
        settings.linkedColor().token(),
        settings.labelColors().entrySet().stream()
            .collect(Collectors.toMap(Map.Entry::getKey, entry -> entry.getValue().token())));
  }

  Settings toSettings() {
    return new Settings(
        eventTypes.entrySet().stream()
            .collect(
                Collectors.toMap(
                    entry -> EventType.valueOf(entry.getKey()),
                    entry -> entry.getValue().toStyle())),
        BlockColor.fromToken(linkedColor),
        labelColors.entrySet().stream()
            .collect(
                Collectors.toMap(
                    Map.Entry::getKey, entry -> BlockColor.fromToken(entry.getValue()))));
  }
}
