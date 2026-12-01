package com.fleetvane.tracking.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fleetvane.tracking.service.GpsPingService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class GpsPingControllerTest {

    @Mock
    private GpsPingService gpsPingService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        GpsPingController controller = new GpsPingController(gpsPingService, new ObjectMapper());
        mockMvc = MockMvcBuilders.standaloneSetup(controller).build();
    }

    @Test
    @DisplayName("Format A (GET query params): parses id, lat, lon, speed, accuracy and returns 200 OK")
    void acceptsGetQueryParams() throws Exception {
        when(gpsPingService.processPing(any())).thenReturn(true);

        mockMvc.perform(get("/api/gps/ping")
                        .param("id", "16475675")
                        .param("lat", "19.21")
                        .param("lon", "73.16")
                        .param("speed", "12.4")
                        .param("accuracy", "15.0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"))
                .andExpect(jsonPath("$.accepted").value(true));

        ArgumentCaptor<GpsPingService.PingPayload> captor = ArgumentCaptor.forClass(GpsPingService.PingPayload.class);
        verify(gpsPingService).processPing(captor.capture());
        assertThat(captor.getValue().deviceIdentifier()).isEqualTo("16475675");
        assertThat(captor.getValue().latitude()).isEqualTo(19.21);
        assertThat(captor.getValue().longitude()).isEqualTo(73.16);
        assertThat(captor.getValue().accuracy()).isEqualTo(15.0);
    }

    @Test
    @DisplayName("Format B (Traccar Client v9/v10+ JSON POST): parses nested coords and returns 200 OK")
    void acceptsModernTraccarJsonPost() throws Exception {
        when(gpsPingService.processPing(any())).thenReturn(true);

        String json = """
                {
                  "device_id": "16475675",
                  "location": {
                    "coords": {
                      "latitude": 19.21,
                      "longitude": 73.16,
                      "speed": 0,
                      "accuracy": 12.5
                    }
                  }
                }
                """;

        mockMvc.perform(post("/api/gps/ping")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"))
                .andExpect(jsonPath("$.accepted").value(true));

        ArgumentCaptor<GpsPingService.PingPayload> captor = ArgumentCaptor.forClass(GpsPingService.PingPayload.class);
        verify(gpsPingService).processPing(captor.capture());
        assertThat(captor.getValue().deviceIdentifier()).isEqualTo("16475675");
        assertThat(captor.getValue().latitude()).isEqualTo(19.21);
        assertThat(captor.getValue().longitude()).isEqualTo(73.16);
        assertThat(captor.getValue().accuracy()).isEqualTo(12.5);
    }

    @Test
    @DisplayName("Malformed JSON payload never throws 400 Bad Request; returns HTTP 200 OK")
    void malformedPayloadReturns200() throws Exception {
        mockMvc.perform(post("/api/gps/ping")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{bad-json"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));
    }
}
