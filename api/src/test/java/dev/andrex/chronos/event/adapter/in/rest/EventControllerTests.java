package dev.andrex.chronos.event.adapter.in.rest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import dev.andrex.chronos.event.application.CreateEventUseCase;
import dev.andrex.chronos.event.application.DeleteEventUseCase;
import dev.andrex.chronos.event.application.EventDetails;
import dev.andrex.chronos.event.application.FindEventsInRangeUseCase;
import dev.andrex.chronos.event.application.FindFreeSlotUseCase;
import dev.andrex.chronos.event.application.ReplaceEventUseCase;
import dev.andrex.chronos.event.domain.Event;
import dev.andrex.chronos.event.domain.FreeSlot;
import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.shared.application.ConflictException;
import dev.andrex.chronos.shared.application.NotFoundException;
import dev.andrex.chronos.shared.domain.DomainValidationException;
import dev.andrex.chronos.task.domain.Link;
import dev.andrex.chronos.task.domain.enums.LinkKind;
import dev.andrex.chronos.task.domain.enums.LinkProvider;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@WebMvcTest(EventController.class)
class EventControllerTests {

  private static final UUID ID = UUID.fromString("6f1c0b2e-4a77-4d1a-9a52-0d5b8f3c1e10");
  private static final Instant START = Instant.parse("2026-12-09T15:00:00Z");
  private static final Instant END = Instant.parse("2026-12-09T16:00:00Z");
  private static final Event EVENT =
      Event.create(
          ID,
          "Standup",
          EventType.MEETING,
          START,
          END,
          List.of(new Link(LinkProvider.LINEAR, LinkKind.ISSUE, "CHR-1")));
  private static final String REPLACE_BODY =
      """
      {"title":"Standup","type":"MEETING","start":"2026-12-09T15:00:00Z",
       "end":"2026-12-09T16:00:00Z","links":[]}
      """;
  private static final String CREATE_BODY =
      """
      {"id":"6f1c0b2e-4a77-4d1a-9a52-0d5b8f3c1e10","title":"Standup","type":"MEETING",
       "start":"2026-12-09T15:00:00Z","end":"2026-12-09T16:00:00Z","links":[]}
      """;

  @Autowired private MockMvcTester mvc;

  @MockitoBean private FindEventsInRangeUseCase findEventsInRange;
  @MockitoBean private FindFreeSlotUseCase findFreeSlot;
  @MockitoBean private CreateEventUseCase createEvent;
  @MockitoBean private ReplaceEventUseCase replaceEvent;
  @MockitoBean private DeleteEventUseCase deleteEvent;

  private MvcTestResult get(String from, String to) {
    var request = mvc.get().uri("/api/events");
    if (from != null) {
      request = request.param("from", from);
    }
    if (to != null) {
      request = request.param("to", to);
    }
    return request.exchange();
  }

  private MvcTestResult send(MockMvcTester.MockMvcRequestBuilder builder, String body) {
    return builder.contentType(MediaType.APPLICATION_JSON).content(body).exchange();
  }

  @Test
  void rangeParsesInstantsWithMillisecondsAndSerializesIsoStrings() {
    when(findEventsInRange.execute(
            Instant.parse("2026-12-08T05:00:00Z"), Instant.parse("2026-12-15T05:00:00Z")))
        .thenReturn(List.of(EVENT));

    assertThat(get("2026-12-08T05:00:00.000Z", "2026-12-15T05:00:00.000Z"))
        .hasStatusOk()
        .bodyJson()
        .extractingPath("$[0].start")
        .isEqualTo("2026-12-09T15:00:00Z");
  }

  @Test
  void rangeRepresentsTheEventFields() {
    when(findEventsInRange.execute(any(), any())).thenReturn(List.of(EVENT));

    assertThat(get("2026-12-08T05:00:00Z", "2026-12-15T05:00:00Z"))
        .bodyJson()
        .extractingPath("$[0]")
        .asMap()
        .containsEntry("type", "MEETING")
        .containsEntry("source", "CHRONOS")
        .containsEntry("id", ID.toString());
  }

  @Test
  void rangeRejectsMissingBoundAndMalformedInstant() {
    assertProblem(get("2026-12-08T05:00:00Z", null));
    assertProblem(get(null, "2026-12-08T05:00:00Z"));
    assertProblem(get("yesterday", "2026-12-08T05:00:00Z"));
  }

  @Test
  void rangeMapsDomainValidationToBadRequest() {
    when(findEventsInRange.execute(any(), any()))
        .thenThrow(new DomainValidationException("from must be before to"));

    assertProblem(get("2026-12-15T05:00:00Z", "2026-12-08T05:00:00Z"));
  }

  @Test
  void freeSlotReturns200WithStartAndEnd() {
    when(findFreeSlot.execute(Duration.ofMinutes(90)))
        .thenReturn(Optional.of(new FreeSlot(START, END)));

    assertThat(mvc.get().uri("/api/events/free-slot").param("durationMinutes", "90").exchange())
        .hasStatusOk()
        .bodyJson()
        .isLenientlyEqualTo(
            "{\"start\":\"2026-12-09T15:00:00Z\",\"end\":\"2026-12-09T16:00:00Z\"}");
  }

  @Test
  void freeSlotReturns204WithNoBodyWhenNoneFits() {
    when(findFreeSlot.execute(any())).thenReturn(Optional.empty());

    MvcTestResult result = mvc.get().uri("/api/events/free-slot").exchange();

    assertThat(result).hasStatus(HttpStatus.NO_CONTENT).body().isEmpty();
  }

  @Test
  void freeSlotDefaultsToSixtyMinutes() {
    when(findFreeSlot.execute(any())).thenReturn(Optional.empty());

    mvc.get().uri("/api/events/free-slot").exchange();

    verify(findFreeSlot).execute(Duration.ofMinutes(60));
  }

  @Test
  void freeSlotMapsDomainValidationToBadRequest() {
    when(findFreeSlot.execute(any())).thenThrow(new DomainValidationException("bad length"));

    assertProblem(mvc.get().uri("/api/events/free-slot").param("durationMinutes", "0").exchange());
  }

  @Test
  void freeSlotRejectsANonNumericDuration() {
    assertProblem(
        mvc.get().uri("/api/events/free-slot").param("durationMinutes", "abc").exchange());
  }

  @Test
  void createReturns201WithTheEvent() {
    when(createEvent.execute(eq(ID), any())).thenReturn(EVENT);

    MvcTestResult result = send(mvc.post().uri("/api/events"), CREATE_BODY);

    assertThat(result)
        .hasStatus(HttpStatus.CREATED)
        .bodyJson()
        .extractingPath("$.id")
        .isEqualTo(ID.toString());
  }

  @Test
  void createMapsConflictTo409() {
    when(createEvent.execute(any(), any())).thenThrow(new ConflictException("already exists"));

    assertProblem(send(mvc.post().uri("/api/events"), CREATE_BODY), HttpStatus.CONFLICT);
  }

  @Test
  void createRejectsMissingFieldUnknownTypeAndBadLinkKind() {
    assertProblem(send(mvc.post().uri("/api/events"), "{}"));
    assertProblem(send(mvc.post().uri("/api/events"), CREATE_BODY.replace("MEETING", "TASK")));
    assertProblem(
        send(
            mvc.post().uri("/api/events"),
            CREATE_BODY.replace(
                "\"links\":[]",
                "\"links\":[{\"provider\":\"LINEAR\",\"kind\":\"BUG\",\"externalId\":\"X\"}]")));
  }

  @Test
  void replaceIgnoresIdAndSourceInTheBody() {
    when(replaceEvent.execute(eq(ID), any())).thenReturn(EVENT);
    String body =
        REPLACE_BODY.replace("{", "{\"id\":\"" + UUID.randomUUID() + "\",\"source\":\"LINEAR\",");

    assertThat(send(mvc.put().uri("/api/events/{id}", ID), body)).hasStatusOk();

    ArgumentCaptor<EventDetails> details = ArgumentCaptor.forClass(EventDetails.class);
    verify(replaceEvent).execute(eq(ID), details.capture());
    assertThat(details.getValue())
        .isEqualTo(new EventDetails("Standup", EventType.MEETING, START, END, List.of()));
  }

  @Test
  void replaceMapsNotFoundTo404() {
    when(replaceEvent.execute(any(), any())).thenThrow(new NotFoundException("missing"));

    assertProblem(send(mvc.put().uri("/api/events/{id}", ID), REPLACE_BODY), HttpStatus.NOT_FOUND);
  }

  @Test
  void replaceMapsDomainValidationTo400() {
    when(replaceEvent.execute(any(), any())).thenThrow(new DomainValidationException("bad"));

    assertProblem(send(mvc.put().uri("/api/events/{id}", ID), REPLACE_BODY));
  }

  @Test
  void deleteReturns204() {
    assertThat(mvc.delete().uri("/api/events/{id}", ID).exchange())
        .hasStatus(HttpStatus.NO_CONTENT);
  }

  @Test
  void deleteMapsNotFoundTo404() {
    doThrow(new NotFoundException("missing")).when(deleteEvent).execute(ID);

    assertProblem(mvc.delete().uri("/api/events/{id}", ID).exchange(), HttpStatus.NOT_FOUND);
  }

  @Test
  void malformedPathUuidIsBadRequest() {
    assertProblem(mvc.delete().uri("/api/events/{id}", "not-a-uuid").exchange());
  }

  private static void assertProblem(MvcTestResult result) {
    assertProblem(result, HttpStatus.BAD_REQUEST);
  }

  private static void assertProblem(MvcTestResult result, HttpStatus status) {
    assertThat(result).hasStatus(status);
    assertThat(result).contentType().isCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON);
  }
}
