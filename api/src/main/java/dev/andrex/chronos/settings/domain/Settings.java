package dev.andrex.chronos.settings.domain;

import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.settings.domain.enums.BlockColor;
import dev.andrex.chronos.settings.domain.enums.Language;
import dev.andrex.chronos.settings.domain.enums.Theme;
import dev.andrex.chronos.shared.domain.Require;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** {@code labelColors} is keyed by Linear label id; map order is not preserved. */
public record Settings(
    Language language,
    Theme theme,
    String timeZone,
    Map<EventType, EventTypeStyle> eventTypes,
    BlockColor linkedColor,
    Map<String, BlockColor> labelColors) {

  private static final String DEFAULT_TIME_ZONE = "America/Bogota";

  // Region ids only: ZoneId.of would also accept offsets such as "+05:00" and "Z".
  private static final Set<String> REGION_IDS = Set.copyOf(ZoneId.getAvailableZoneIds());

  public Settings {
    Require.notNull(language, "language");
    Require.notNull(theme, "theme");
    Require.that(
        timeZone != null && REGION_IDS.contains(timeZone), "time zone must be a region id");
    Require.notNull(eventTypes, "eventTypes");
    Require.that(
        eventTypes.keySet().equals(EnumSet.allOf(EventType.class)),
        "every event type needs a color");
    Require.notNull(linkedColor, "linkedColor");
    Require.notNull(labelColors, "labelColors");

    List<BlockColor> exclusiveColors = new ArrayList<>();
    eventTypes.values().forEach(style -> exclusiveColors.add(style.color()));
    exclusiveColors.add(linkedColor);
    Require.that(
        new HashSet<>(exclusiveColors).size() == exclusiveColors.size(),
        "event type colors and linked color must differ");

    labelColors.forEach((labelId, color) -> {
      Require.notBlank(labelId, "label id");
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
    return new Settings(
        Language.EN, Theme.DARK, DEFAULT_TIME_ZONE, styles, BlockColor.ACCENT, Map.of());
  }

  public ZoneId zoneId() {
    return ZoneId.of(timeZone);
  }

  // No default branch: a new EventType must get a color here to compile.
  private static BlockColor defaultColor(EventType type) {
    return switch (type) {
      case EVENT -> BlockColor.NEUTRAL;
      case MEETING -> BlockColor.CATEGORY_PURPLE;
    };
  }
}
