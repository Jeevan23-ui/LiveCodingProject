package com.Darshan.interview_service.service;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClientException;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class Judge0ServiceTests {
    private static final String SUBMIT = "https://judge.example/submissions?base64_encoded=true";
    private static final String RESULT = "https://judge.example/submissions/test-token?base64_encoded=true";
    private Judge0Service service;
    private MockRestServiceServer server;

    @BeforeEach
    void setup() {
        service = new Judge0Service("https://judge.example/");
        server = MockRestServiceServer.bindTo(service.client()).build();
    }

    @Test
    void submitsUtf8CodeAndReadsExecutionStatus() {
        String code = "print('café')";
        String encoded = Base64.getEncoder().encodeToString(code.getBytes(StandardCharsets.UTF_8));
        server.expect(requestTo(SUBMIT)).andExpect(method(HttpMethod.POST))
                .andExpect(jsonPath("$.source_code").value(encoded))
                .andExpect(jsonPath("$.language_id").value(71))
                .andRespond(withSuccess("{\"token\":\"test-token\"}", MediaType.APPLICATION_JSON));
        server.expect(requestTo(RESULT)).andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess("{\"status\":{\"id\":3,\"description\":\"Accepted\"}}", MediaType.APPLICATION_JSON));
        assertEquals(3, service.submitAndWait(code, "python", "").path("status").path("id").asInt());
        server.verify();
    }

    @Test
    void rejectsMalformedResponse() {
        server.expect(requestTo(SUBMIT)).andRespond(withSuccess("not JSON", MediaType.TEXT_PLAIN));
        assertThrows(RestClientException.class, () -> service.submitAndWait("class Main {}", "java", ""));
        server.verify();
    }

    @Test
    void doesNotRetryARateLimitedSubmission() {
        server.expect(requestTo(SUBMIT)).andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));
        assertThrows(RestClientException.class, () -> service.submitAndWait("int main() {}", "cpp", ""));
        server.verify();
    }

    @Test
    void treatsInternalRunnerErrorAsUnavailable() {
        server.expect(requestTo(SUBMIT)).andRespond(withSuccess("{\"token\":\"test-token\"}", MediaType.APPLICATION_JSON));
        server.expect(requestTo(RESULT))
                .andRespond(withSuccess("{\"status\":{\"id\":13,\"description\":\"Internal Error\"}}", MediaType.APPLICATION_JSON));
        assertThrows(RestClientException.class, () -> service.submitAndWait("print(1)", "python", ""));
        server.verify();
    }
}
