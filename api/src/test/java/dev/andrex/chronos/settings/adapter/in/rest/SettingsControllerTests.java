package dev.andrex.chronos.settings.adapter.in.rest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import dev.andrex.chronos.event.domain.enums.EventType;
import dev.andrex.chronos.settings.application.GetSettingsUseCase;
import dev.andrex.chronos.settings.application.SaveSettingsUseCase;
import dev.andrex.chronos.settings.domain.EventTypeStyle;
import dev.andrex.chronos.settings.domain.Settings;
import dev.andrex.chronos.settings.domain.enums.BlockColor;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@WebMvcTest(SettingsController.class)
class SettingsControllerTests {

  private static final String VALID_BODY =
      """
      {"eventTypes":{"EVENT":{"color":"neutral","customName":null},
       "MEETING":{"color":"category-purple","customName":"Sync"}},
       "linkedColor":"accent","labelColors":{"lbl-1":"category-pink"}}
      """;

  @Autowired private MockMvcTester mvc;

  @MockitoBean private GetSettingsUseCase getSettings;
  @MockitoBean private SaveSettingsUseCase saveSettings;

  private MvcTestResult put(String body) {
    return mvc.put()
        .uri("/api/settings")
        .contentType(MediaType.APPLICATION_JSON)
        .content(body)
        .exchange();
  }

  @Test
  void getReturnsTokensAndExplicitNullCustomName() {
    when(getSettings.execute()).thenReturn(Settings.defaults());

    assertThat(mvc.get().uri("/api/settings"))
        .hasStatusOk()
        .bodyJson()
        .isStrictlyEqualTo(
            """
            {"eventTypes":{"EVENT":{"color":"neutral","customName":null},
            "MEETING":{"color":"category-purple","customName":null}},
            "linkedColor":"accent","labelColors":{}}
            """);
  }

  @Test
  void putPassesTheDomainSettingsToTheUseCaseAndReturnsTheSavedDocument() {
    when(saveSettings.execute(any())).thenAnswer(invocation -> invocation.getArgument(0));

    assertThat(put(VALID_BODY)).hasStatusOk().bodyJson().isLenientlyEqualTo(VALID_BODY);

    ArgumentCaptor<Settings> saved = ArgumentCaptor.forClass(Settings.class);
    verify(saveSettings).execute(saved.capture());
    assertThat(saved.getValue().eventTypes())
        .containsEntry(EventType.MEETING, new EventTypeStyle(BlockColor.CATEGORY_PURPLE, "Sync"));
    assertThat(saved.getValue().labelColors()).isEqualTo(Map.of("lbl-1", BlockColor.CATEGORY_PINK));
  }

  @Test
  void putAcceptsAnAbsentCustomName() {
    when(saveSettings.execute(any())).thenAnswer(invocation -> invocation.getArgument(0));

    assertThat(put(VALID_BODY.replace(",\"customName\":null", ""))).hasStatusOk();
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        // clash between EVENT and linked
        "{\"eventTypes\":{\"EVENT\":{\"color\":\"accent\"},\"MEETING\":{\"color\":\"category-purple\"}},\"linkedColor\":\"accent\",\"labelColors\":{}}",
        // unknown color
        "{\"eventTypes\":{\"EVENT\":{\"color\":\"red\"},\"MEETING\":{\"color\":\"category-purple\"}},\"linkedColor\":\"accent\",\"labelColors\":{}}",
        // missing MEETING
        "{\"eventTypes\":{\"EVENT\":{\"color\":\"neutral\"}},\"linkedColor\":\"accent\",\"labelColors\":{}}",
        // label color info
        "{\"eventTypes\":{\"EVENT\":{\"color\":\"neutral\"},\"MEETING\":{\"color\":\"category-purple\"}},\"linkedColor\":\"accent\",\"labelColors\":{\"l\":\"info\"}}",
        // null label color
        "{\"eventTypes\":{\"EVENT\":{\"color\":\"neutral\"},\"MEETING\":{\"color\":\"category-purple\"}},\"linkedColor\":\"accent\",\"labelColors\":{\"l\":null}}",
        // blank label id
        "{\"eventTypes\":{\"EVENT\":{\"color\":\"neutral\"},\"MEETING\":{\"color\":\"category-purple\"}},\"linkedColor\":\"accent\",\"labelColors\":{\" \":\"neutral\"}}",
        // label id with a dot
        "{\"eventTypes\":{\"EVENT\":{\"color\":\"neutral\"},\"MEETING\":{\"color\":\"category-purple\"}},\"linkedColor\":\"accent\",\"labelColors\":{\"a.b\":\"neutral\"}}",
        // blank custom name
        "{\"eventTypes\":{\"EVENT\":{\"color\":\"neutral\",\"customName\":\"  \"},\"MEETING\":{\"color\":\"category-purple\"}},\"linkedColor\":\"accent\",\"labelColors\":{}}",
        // custom name over the maximum length
        "{\"eventTypes\":{\"EVENT\":{\"color\":\"neutral\",\"customName\":\"xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx\"},\"MEETING\":{\"color\":\"category-purple\"}},\"linkedColor\":\"accent\",\"labelColors\":{}}",
        // null eventTypes
        "{\"eventTypes\":null,\"linkedColor\":\"accent\",\"labelColors\":{}}",
        // malformed JSON
        "{\"eventTypes\":",
        // unknown event type key
        "{\"eventTypes\":{\"EVENT\":{\"color\":\"neutral\"},\"MEETING\":{\"color\":\"category-purple\"},\"TASK\":{\"color\":\"info\"}},\"linkedColor\":\"accent\",\"labelColors\":{}}"
      })
  void invalidSettingsAreRejectedWithoutSaving(String body) {
    MvcTestResult result = put(body);

    assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
    assertThat(result).contentType().isCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON);
    verify(saveSettings, never()).execute(any());
    verifyNoInteractions(getSettings);
  }
}
