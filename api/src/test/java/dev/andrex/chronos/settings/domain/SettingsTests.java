package dev.andrex.chronos.settings.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.settings.domain.enums.BlockColor;
import dev.andrex.chronos.settings.domain.enums.Language;
import dev.andrex.chronos.settings.domain.enums.Theme;
import dev.andrex.chronos.shared.domain.DomainValidationException;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;

class SettingsTests {

  private static Settings with(
      String timeZone,
      Map<EventType, EventTypeStyle> eventTypes,
      BlockColor linkedColor,
      Map<String, BlockColor> labelColors) {
    return new Settings(Language.EN, Theme.DARK, timeZone, eventTypes, linkedColor, labelColors);
  }

  private static Map<EventType, EventTypeStyle> styles(BlockColor event, BlockColor meeting) {
    return Map.of(
        EventType.EVENT, new EventTypeStyle(event, null),
        EventType.MEETING, new EventTypeStyle(meeting, null));
  }

  @Test
  void defaultsAreValidAndUseTheAgreedValues() {
    Settings defaults = Settings.defaults();

    assertThat(defaults.language()).isEqualTo(Language.EN);
    assertThat(defaults.theme()).isEqualTo(Theme.DARK);
    assertThat(defaults.timeZone()).isEqualTo("America/Bogota");
    assertThat(defaults.zoneId().getId()).isEqualTo("America/Bogota");
  }

  @Test
  void colorRepeatedBetweenEventTypesIsRejected() {
    assertThatThrownBy(() ->
            with(
                "America/Bogota",
                styles(BlockColor.NEUTRAL, BlockColor.NEUTRAL),
                BlockColor.ACCENT,
                Map.of()))
        .isInstanceOf(DomainValidationException.class)
        .hasMessageContaining("must differ");
  }

  @Test
  void linkedColorSharedWithAnEventTypeIsRejected() {
    assertThatThrownBy(() ->
            with(
                "America/Bogota",
                styles(BlockColor.NEUTRAL, BlockColor.CATEGORY_PURPLE),
                BlockColor.NEUTRAL,
                Map.of()))
        .isInstanceOf(DomainValidationException.class)
        .hasMessageContaining("must differ");
  }

  @Test
  void missingEventTypeStyleIsRejected() {
    Settings defaults = Settings.defaults();

    assertThatThrownBy(() ->
            with(
                defaults.timeZone(),
                Map.of(EventType.EVENT, new EventTypeStyle(BlockColor.NEUTRAL, null)),
                defaults.linkedColor(),
                Map.of()))
        .isInstanceOf(DomainValidationException.class)
        .hasMessageContaining("every event type");
  }

  @Test
  void labelColorAllowedOnLabelsIsKept() {
    Settings defaults = Settings.defaults();

    Settings settings =
        with(
            defaults.timeZone(),
            defaults.eventTypes(),
            defaults.linkedColor(),
            Map.of("label-1", BlockColor.CATEGORY_YELLOW));

    assertThat(settings.labelColors()).containsEntry("label-1", BlockColor.CATEGORY_YELLOW);
  }

  @ParameterizedTest
  @EnumSource(
      value = BlockColor.class,
      names = {"ACCENT", "INFO"})
  void labelColorNotAllowedOnLabelsIsRejected(BlockColor color) {
    Settings defaults = Settings.defaults();

    assertThatThrownBy(() ->
            with(
                defaults.timeZone(),
                defaults.eventTypes(),
                defaults.linkedColor(),
                Map.of("label-1", color)))
        .isInstanceOf(DomainValidationException.class)
        .hasMessageContaining("label-1");
  }

  @ParameterizedTest
  @ValueSource(strings = {"+05:00", "Z", "UTC+5"})
  void timeZoneThatIsNotARegionIdIsRejected(String timeZone) {
    Settings defaults = Settings.defaults();

    assertThatThrownBy(() ->
            with(timeZone, defaults.eventTypes(), defaults.linkedColor(), defaults.labelColors()))
        .isInstanceOf(DomainValidationException.class)
        .hasMessageContaining("region id");
  }
}
