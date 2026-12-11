package dev.andrex.chronos.settings.domain;

import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.settings.domain.enums.BlockColor;
import dev.andrex.chronos.shared.domain.Require;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** {@code labelColors} is keyed by Linear label id; map order is not preserved. */
public record Settings(
    Map<EventType, EventTypeStyle> eventTypes,
    BlockColor linkedColor,
    Map<String, BlockColor> labelColors) {

  static final int MAX_LABEL_ID_LENGTH = 100;
  public static final int MAX_LABEL_COLORS = 500;

  public Settings {
    Require.notNull(eventTypes, "eventTypes");
    Require.that(
        eventTypes.keySet().equals(EnumSet.allOf(EventType.class)),
        "every event type needs a color");
    Require.notNull(linkedColor, "linkedColor");
    Require.notNull(labelColors, "labelColors");
    Require.that(
        labelColors.size() <= MAX_LABEL_COLORS, "labelColors must be at most " + MAX_LABEL_COLORS);

    List<BlockColor> exclusiveColors = new ArrayList<>();
    eventTypes.values().forEach(style -> exclusiveColors.add(style.color()));
    exclusiveColors.add(linkedColor);
    Require.that(
        new HashSet<>(exclusiveColors).size() == exclusiveColors.size(),
        "event type colors and linked color must differ");

    labelColors.forEach((labelId, color) -> {
      Require.notBlank(labelId, "label id");
      // Mongo map keys cannot contain '.' or start with '$'.
      Require.that(
          !labelId.contains(".")
              && !labelId.startsWith("$")
              && labelId.length() <= MAX_LABEL_ID_LENGTH,
          "label id is not a safe key");
      Require.that(
          color != null && color.allowedOnLabels(), "color not allowed on label " + labelId);
    });
    eventTypes = Map.copyOf(eventTypes);
    labelColors = Map.copyOf(labelColors);
  }

  public static Settings defaults() {
    Map<EventType, EventTypeStyle> styles =
        EnumSet.allOf(EventType.class).stream()
            .collect(
                Collectors.toMap(
                    type -> type, type -> new EventTypeStyle(defaultColor(type), null)));
    return new Settings(styles, BlockColor.ACCENT, Map.of());
  }

  // No default branch: a new EventType must get a color here to compile.
  private static BlockColor defaultColor(EventType type) {
    return switch (type) {
      case EVENT -> BlockColor.NEUTRAL;
      case MEETING -> BlockColor.CATEGORY_PURPLE;
    };
  }
}
