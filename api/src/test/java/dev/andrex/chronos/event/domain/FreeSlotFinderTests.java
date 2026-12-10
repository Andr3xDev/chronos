package dev.andrex.chronos.event.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.shared.domain.DomainValidationException;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class FreeSlotFinderTests {

  private static final Duration HOUR = Duration.ofMinutes(60);
  private static final Instant TEN = Instant.parse("2026-12-09T10:00:00Z");

  private static Event busy(Instant start, Instant end) {
    return Event.create(UUID.randomUUID(), "Busy", EventType.MEETING, start, end, List.of());
  }

  private static Event busy(String start, String end) {
    return busy(Instant.parse(start), Instant.parse(end));
  }

  private static Optional<FreeSlot> find(List<Event> events, String now, Duration length) {
    return FreeSlotFinder.find(events, Instant.parse(now), length);
  }

  private static void assertStart(Optional<FreeSlot> slot, String expectedStart) {
    assertThat(slot).map(FreeSlot::start).contains(Instant.parse(expectedStart));
  }

  @Test
  void keepsAnExactBoundary() {
    assertStart(find(List.of(), "2026-12-09T13:15:00Z", HOUR), "2026-12-09T13:15:00Z");
  }

  @Test
  void roundsUpInsideAQuarter() {
    assertStart(find(List.of(), "2026-12-09T13:20:00Z", HOUR), "2026-12-09T13:30:00Z");
  }

  @Test
  void anySecondOrSubSecondPushesToTheNextBoundary() {
    assertStart(find(List.of(), "2026-12-09T13:15:01Z", HOUR), "2026-12-09T13:30:00Z");
    assertStart(find(List.of(), "2026-12-09T13:15:00.001Z", HOUR), "2026-12-09T13:30:00Z");
  }

  @Test
  void skipsABusyEvent() {
    var events = List.of(busy("2026-12-09T10:00:00Z", "2026-12-09T11:00:00Z"));

    assertStart(find(events, "2026-12-09T10:00:00Z", HOUR), "2026-12-09T11:00:00Z");
  }

  @Test
  void anOffGridEventEndGivesTheNextCandidate() {
    var events = List.of(busy("2026-12-09T10:00:00Z", "2026-12-09T10:07:00Z"));

    assertStart(find(events, "2026-12-09T10:00:00Z", HOUR), "2026-12-09T10:15:00Z");
  }

  @Test
  void touchingEdgesAreFreeOnBothSides() {
    var events = List.of(busy("2026-12-09T09:00:00Z", "2026-12-09T10:00:00Z"));

    assertStart(find(events, "2026-12-09T09:00:00Z", HOUR), "2026-12-09T10:00:00Z");
    assertThat(find(events, "2026-12-09T08:00:00Z", HOUR))
        .contains(
            new FreeSlot(
                Instant.parse("2026-12-09T08:00:00Z"), Instant.parse("2026-12-09T09:00:00Z")));
  }

  @Test
  void partialOverlapIsBusy() {
    var events = List.of(busy("2026-12-09T09:00:00Z", "2026-12-09T10:00:00Z"));

    assertStart(find(events, "2026-12-09T08:30:00Z", HOUR), "2026-12-09T10:00:00Z");
  }

  @Test
  void nightAndWeekendAreAllowed() {
    // Saturday 23:00 America/Bogota
    assertStart(find(List.of(), "2026-12-13T04:00:00Z", HOUR), "2026-12-13T04:00:00Z");
  }

  @Test
  void aSlotMayCrossMidnight() {
    // 23:30 America/Bogota plus 60 minutes
    assertThat(find(List.of(), "2026-12-10T04:30:00Z", HOUR))
        .contains(
            new FreeSlot(
                Instant.parse("2026-12-10T04:30:00Z"), Instant.parse("2026-12-10T05:30:00Z")));
  }

  @Test
  void aFullDayLengthEndsExactly24HoursLater() {
    assertThat(find(List.of(), "2026-12-09T10:00:00Z", Duration.ofMinutes(1440)))
        .contains(new FreeSlot(TEN, TEN.plus(Duration.ofHours(24))));
  }

  @Test
  void theLastCandidateInsideTheHorizonIsReturned() {
    // thirteen 24 h events plus one of 23 h 45 min fill every start up to limit - 15 min
    List<Event> events = new ArrayList<>();
    Instant cursor = TEN;
    for (int day = 0; day < 13; day++) {
      events.add(busy(cursor, cursor.plus(Duration.ofHours(24))));
      cursor = cursor.plus(Duration.ofHours(24));
    }
    events.add(busy(cursor, cursor.plus(Duration.ofMinutes(23 * 60 + 45))));

    assertThat(find(events, "2026-12-09T10:00:00Z", HOUR))
        .map(FreeSlot::start)
        .contains(TEN.plus(FreeSlotFinder.HORIZON).minus(FreeSlotFinder.STEP));
  }

  @Test
  void aSlotStartingAtTheHorizonIsNotReturned() {
    List<Event> events = new ArrayList<>();
    for (int day = 0; day < 14; day++) {
      Instant start = TEN.plus(Duration.ofHours(24L * day));
      events.add(busy(start, start.plus(Duration.ofHours(24))));
    }

    assertThat(find(events, "2026-12-09T10:00:00Z", HOUR)).isEmpty();
  }

  @Test
  void searchEndIsTheRoundedStartPlusHorizonPlusLength() {
    assertThat(FreeSlotFinder.searchEnd(Instant.parse("2026-12-09T10:05:00Z"), HOUR))
        .isEqualTo(Instant.parse("2026-12-23T11:15:00Z"));
  }

  @ParameterizedTest
  @ValueSource(longs = {0, -1, 1441})
  void rejectsLengthsOutsideOneToFourteenFortyMinutes(long minutes) {
    Duration length = Duration.ofMinutes(minutes);

    assertThatThrownBy(() -> FreeSlotFinder.requireValidLength(length))
        .isInstanceOf(DomainValidationException.class);
    assertThatThrownBy(() -> FreeSlotFinder.find(List.of(), TEN, length))
        .isInstanceOf(DomainValidationException.class);
    assertThatThrownBy(() -> FreeSlotFinder.searchEnd(TEN, length))
        .isInstanceOf(DomainValidationException.class);
  }
}
