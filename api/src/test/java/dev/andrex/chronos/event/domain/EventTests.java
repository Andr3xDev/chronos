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
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class EventTests {

  private static final ZoneId BOGOTA = ZoneId.of("America/Bogota");
  private static final UUID ID = UUID.fromString("6f1c0b2e-4a77-4d1a-9a52-0d5b8f3c1e10");
  private static final Instant LOCAL_MIDNIGHT_START = Instant.parse("2026-03-10T22:00:00Z");
  private static final Instant LOCAL_MIDNIGHT = Instant.parse("2026-03-11T05:00:00Z");
  private static final Instant PAST_LOCAL_MIDNIGHT = Instant.parse("2026-03-11T05:01:00Z");

  private static Event create(Instant start, Instant end) {
    return Event.create(ID, "Standup", EventType.MEETING, start, end, List.of(), BOGOTA);
  }

  @ParameterizedTest
  @CsvSource({
    // ends exactly at local midnight
    "2026-03-10T22:00:00Z, 2026-03-11T05:00:00Z",
    // crosses midnight in UTC, same local day
    "2026-03-10T23:00:00Z, 2026-03-11T02:00:00Z"
  })
  void eventOnTheSameLocalDayIsAccepted(Instant start, Instant end) {
    assertThatCode(() -> create(start, end)).doesNotThrowAnyException();
  }

  @ParameterizedTest
  @CsvSource({
    // one minute past local midnight
    "2026-03-10T22:00:00Z, 2026-03-11T05:01:00Z",
    // same UTC day, crosses local midnight
    "2026-03-10T04:00:00Z, 2026-03-10T06:00:00Z"
  })
  void eventCrossingLocalMidnightIsRejected(Instant start, Instant end) {
    assertThatThrownBy(() -> create(start, end)).isInstanceOf(DomainValidationException.class);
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
  void editAppliesTheSameDayRule() {
    Event original = create(LOCAL_MIDNIGHT_START, LOCAL_MIDNIGHT);

    assertThatThrownBy(() ->
            original.edit(
                "Standup",
                EventType.MEETING,
                LOCAL_MIDNIGHT_START,
                PAST_LOCAL_MIDNIGHT,
                List.of(),
                BOGOTA))
        .isInstanceOf(DomainValidationException.class);
  }

  @Test
  void editKeepsIdAndSourceAndReplacesTheRest() {
    Event original = create(LOCAL_MIDNIGHT_START, LOCAL_MIDNIGHT);

    Event edited =
        original.edit(
            "Retro", EventType.EVENT, LOCAL_MIDNIGHT_START, LOCAL_MIDNIGHT, List.of(), BOGOTA);

    assertThat(edited.id()).isEqualTo(ID);
    assertThat(edited.source()).isEqualTo(EventSource.CHRONOS);
    assertThat(edited.title()).isEqualTo("Retro");
    assertThat(edited.type()).isEqualTo(EventType.EVENT);
  }

  @Test
  void repeatedLinksAreRejected() {
    Link link = new Link(LinkProvider.LINEAR, LinkKind.ISSUE, "CHR-1");

    assertThatThrownBy(() ->
            Event.create(
                ID,
                "Standup",
                EventType.MEETING,
                LOCAL_MIDNIGHT_START,
                LOCAL_MIDNIGHT,
                List.of(link, link),
                BOGOTA))
        .isInstanceOf(DomainValidationException.class);
  }

  @Test
  void eventCrossingLocalMidnightStillLoadsThroughConstructor() {
    Event loaded =
        new Event(
            ID,
            "Late",
            EventType.EVENT,
            LOCAL_MIDNIGHT_START,
            PAST_LOCAL_MIDNIGHT,
            EventSource.CHRONOS,
            List.of());

    assertThat(loaded.end()).isEqualTo(PAST_LOCAL_MIDNIGHT);
  }
}
