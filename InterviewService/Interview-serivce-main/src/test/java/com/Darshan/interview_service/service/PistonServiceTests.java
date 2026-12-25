package com.Darshan.interview_service.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClientException;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class PistonServiceTests {
    private PistonService service;
    private MockRestServiceServer server;

    @BeforeEach
    void setup() {
        service = new PistonService("http://piston:2000/");
        server = MockRestServiceServer.bindTo(service.client()).build();
    }

    @Test
    void mapsSuccessfulExecutionToExistingGradingFormat() {
        server.expect(requestTo("http://piston:2000/api/v2/execute"))
                .andExpect(jsonPath("$.language").value("python"))
                .andExpect(jsonPath("$.files[0].name").value("main.py"))
                .andExpect(jsonPath("$.stdin").value("input"))
                .andRespond(withSuccess("""
                        {"run":{"stdout":"ok\\n","stderr":"","code":0,"signal":null,"status":null}}
                        """, MediaType.APPLICATION_JSON));
        var result = service.submitAndWait("print(input())", "python", "input");
        assertEquals("Accepted", result.path("status").path("description").asText());
        assertEquals("ok\n", decode(result.path("stdout").asText()));
        server.verify();
    }

    @Test
    void preservesCompilationErrorsAsCodeVerdicts() {
        server.expect(requestTo("http://piston:2000/api/v2/execute"))
                .andExpect(jsonPath("$.language").value("c++"))
                .andRespond(withSuccess("""
                        {"compile":{"output":"syntax error","code":1,"signal":null,"status":"RE"}}
                        """, MediaType.APPLICATION_JSON));
        var result = service.submitAndWait("int main( {", "cpp", "");
        assertEquals("Compilation Error", result.path("status").path("description").asText());
        assertEquals("syntax error", decode(result.path("compile_output").asText()));
        server.verify();
    }

    @Test
    void reportsRunnerInternalErrorsAsUnavailable() {
        server.expect(requestTo("http://piston:2000/api/v2/execute"))
                .andRespond(withSuccess("""
                        {"run":{"stdout":"","stderr":"","code":null,"signal":null,"status":"XX"}}
                        """, MediaType.APPLICATION_JSON));
        assertThrows(RestClientException.class, () -> service.submitAndWait("print(1)", "python", ""));
        server.verify();
    }

    private String decode(String encoded) {
        return new String(Base64.getDecoder().decode(encoded), StandardCharsets.UTF_8);
    }
}
