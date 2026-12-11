package dev.andrex.chronos.settings.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.settings.domain.enums.BlockColor;
import dev.andrex.chronos.shared.domain.DomainValidationException;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.MethodSource;

class SettingsTests {

  private static Settings with(
      Map<EventType, EventTypeStyle> eventTypes,
      BlockColor linkedColor,
      Map<String, BlockColor> labelColors) {
    return new Settings(eventTypes, linkedColor, labelColors);
  }

  private static Stream<String> unsafeLabelIds() {
    return Stream.of("a.b", "$id", "x".repeat(Settings.MAX_LABEL_ID_LENGTH + 1));
  }

  private static Map<EventType, EventTypeStyle> styles(BlockColor event, BlockColor meeting) {
    return Map.of(
        EventType.EVENT, new EventTypeStyle(event, null),
        EventType.MEETING, new EventTypeStyle(meeting, null));
  }

  @Test
  void defaultsAreValidAndUseTheAgreedValues() {
    Settings defaults = Settings.defaults();

    assertThat(defaults.eventTypes())
        .containsOnly(
            Map.entry(EventType.EVENT, new EventTypeStyle(BlockColor.NEUTRAL, null)),
            Map.entry(EventType.MEETING, new EventTypeStyle(BlockColor.CATEGORY_PURPLE, null)));
    assertThat(defaults.linkedColor()).isEqualTo(BlockColor.ACCENT);
    assertThat(defaults.labelColors()).isEmpty();
  }

  @ParameterizedTest
  @MethodSource("unsafeLabelIds")
  void unsafeLabelIdIsRejected(String labelId) {
    Settings defaults = Settings.defaults();

    assertThatThrownBy(() ->
            with(
                defaults.eventTypes(), defaults.linkedColor(), Map.of(labelId, BlockColor.NEUTRAL)))
        .isInstanceOf(DomainValidationException.class)
        .hasMessageContaining("not a safe key");
  }

  @Test
  void labelIdAtTheMaximumLengthIsAccepted() {
    Settings defaults = Settings.defaults();
    String labelId = "x".repeat(Settings.MAX_LABEL_ID_LENGTH);

    Settings settings =
        with(defaults.eventTypes(), defaults.linkedColor(), Map.of(labelId, BlockColor.NEUTRAL));

    assertThat(settings.labelColors()).containsKey(labelId);
  }

  @Test
  void customNameOverTheMaximumLengthIsRejected() {
    String name = "x".repeat(EventTypeStyle.MAX_CUSTOM_NAME_LENGTH + 1);

    assertThatThrownBy(() -> new EventTypeStyle(BlockColor.NEUTRAL, name))
        .isInstanceOf(DomainValidationException.class)
        .hasMessageContaining("custom name");
    assertThat(new EventTypeStyle(BlockColor.NEUTRAL, name.substring(1)).customName())
        .hasSize(EventTypeStyle.MAX_CUSTOM_NAME_LENGTH);
  }

  @Test
  void moreLabelColorsThanTheMaximumAreRejected() {
    Settings defaults = Settings.defaults();
    Map<String, BlockColor> labelColors =
        IntStream.rangeClosed(0, Settings.MAX_LABEL_COLORS)
            .boxed()
            .collect(Collectors.toMap(index -> "label-" + index, index -> BlockColor.NEUTRAL));

    assertThatThrownBy(() -> with(defaults.eventTypes(), defaults.linkedColor(), labelColors))
        .isInstanceOf(DomainValidationException.class)
        .hasMessageContaining("labelColors");
  }

  @Test
  void colorRepeatedBetweenEventTypesIsRejected() {
    assertThatThrownBy(
            () -> with(styles(BlockColor.NEUTRAL, BlockColor.NEUTRAL), BlockColor.ACCENT, Map.of()))
        .isInstanceOf(DomainValidationException.class)
        .hasMessageContaining("must differ");
  }

  @Test
  void linkedColorSharedWithAnEventTypeIsRejected() {
    assertThatThrownBy(() ->
            with(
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
            defaults.eventTypes(),
            defaults.linkedColor(),
            Map.of("label-1", BlockColor.CATEGORY_YELLOW));

    assertThat(settings.labelColors()).containsEntry("label-1", BlockColor.CATEGORY_YELLOW);
  }

  @ParameterizedTest
  @EnumSource(
      value = BlockColor.class,
      names = {"ACCENT", "INFO", "SUCCESS", "WARNING", "DANGER"})
  void labelColorNotAllowedOnLabelsIsRejected(BlockColor color) {
    Settings defaults = Settings.defaults();

    assertThatThrownBy(
            () -> with(defaults.eventTypes(), defaults.linkedColor(), Map.of("label-1", color)))
        .isInstanceOf(DomainValidationException.class)
        .hasMessageContaining("label-1");
  }
}
