package dev.andrex.chronos.event.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.andrex.chronos.event.domain.enums.EventSource;
import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.shared.domain.DomainValidationException;
import dev.andrex.chronos.task.domain.Link;
import dev.andrex.chronos.task.domain.enums.LinkKind;
import dev.andrex.chronos.task.domain.enums.LinkProvider;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class EventTests {

  private static final UUID ID = UUID.fromString("6f1c0b2e-4a77-4d1a-9a52-0d5b8f3c1e10");
  private static final Instant START = Instant.parse("2026-03-10T22:00:00Z");
  private static final Instant END = Instant.parse("2026-03-11T05:00:00Z");
  private static final Instant EXACTLY_24_HOURS = Instant.parse("2026-03-11T22:00:00Z");
  private static final Instant PAST_24_HOURS = Instant.parse("2026-03-11T22:01:00Z");

  private static Event create(Instant start, Instant end) {
    return Event.create(ID, "Standup", EventType.MEETING, start, end, List.of());
  }

  private static Event createTitled(String title) {
    return Event.create(ID, title, EventType.MEETING, START, END, List.of());
  }

  private static List<Link> links(int count) {
    return IntStream.range(0, count)
        .mapToObj(index -> new Link(LinkProvider.LINEAR, LinkKind.ISSUE, "CHR-" + index))
        .toList();
  }

  @Test
  void eventCrossingMidnightIsAccepted() {
    assertThatCode(() -> create(START, END)).doesNotThrowAnyException();
  }

  @Test
  void eventOfExactly24HoursIsAccepted() {
    assertThatCode(() -> create(START, EXACTLY_24_HOURS)).doesNotThrowAnyException();
  }

  @Test
  void eventPast24HoursIsRejected() {
    assertThatThrownBy(() -> create(START, PAST_24_HOURS))
        .isInstanceOf(DomainValidationException.class)
        .hasMessage("event must last at most 24 hours");
  }

  @Test
  void editPast24HoursIsRejected() {
    Event original = create(START, END);

    assertThatThrownBy(
            () -> original.edit("Standup", EventType.MEETING, START, PAST_24_HOURS, List.of()))
        .isInstanceOf(DomainValidationException.class);
  }

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      value = {
        "2026-03-10T15:00:00Z | 2026-03-10T15:00:00Z | end must be after start",
        "2026-03-10T15:00:00Z | 2026-03-10T14:00:00Z | end must be after start",
        "2026-03-10T15:00:30Z | 2026-03-10T16:00:00Z | start must be a whole minute",
        "2026-03-10T15:00:00Z | 2026-03-10T16:00:30Z | end must be a whole minute"
      })
  void invalidTimesAreRejectedWithTheirOwnMessage(Instant start, Instant end, String message) {
    assertThatThrownBy(() -> create(start, end))
        .isInstanceOf(DomainValidationException.class)
        .hasMessage(message);
  }

  @Test
  void editKeepsIdAndSourceAndReplacesTheRest() {
    Event original = create(START, END);

    Event edited = original.edit("Retro", EventType.EVENT, START, END, List.of());

    assertThat(edited.id()).isEqualTo(ID);
    assertThat(edited.source()).isEqualTo(EventSource.CHRONOS);
    assertThat(edited.title()).isEqualTo("Retro");
    assertThat(edited.type()).isEqualTo(EventType.EVENT);
  }

  @Test
  void repeatedLinksAreRejected() {
    Link link = new Link(LinkProvider.LINEAR, LinkKind.ISSUE, "CHR-1");

    assertThatThrownBy(
            () -> Event.create(ID, "Standup", EventType.MEETING, START, END, List.of(link, link)))
        .isInstanceOf(DomainValidationException.class);
  }

  @Test
  void titleOfMaxLengthIsAcceptedAndOneMoreIsRejected() {
    assertThatCode(() -> createTitled("a".repeat(Event.MAX_TITLE_LENGTH)))
        .doesNotThrowAnyException();
    assertThatThrownBy(() -> createTitled("a".repeat(Event.MAX_TITLE_LENGTH + 1)))
        .isInstanceOf(DomainValidationException.class);
  }

  @Test
  void maxLinksAreAcceptedAndOneMoreIsRejected() {
    assertThatCode(() ->
            Event.create(ID, "Standup", EventType.MEETING, START, END, links(Event.MAX_LINKS)))
        .doesNotThrowAnyException();
    assertThatThrownBy(() ->
            Event.create(ID, "Standup", EventType.MEETING, START, END, links(Event.MAX_LINKS + 1)))
        .isInstanceOf(DomainValidationException.class);
  }
}
