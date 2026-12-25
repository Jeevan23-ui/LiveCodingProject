package com.Darshan.interview_service.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@ConditionalOnProperty(name = "runner.provider", havingValue = "piston")
public class PistonService implements CodeRunnerService {
    private static final Map<String, String> LANGUAGES = Map.of(
            "python", "python", "java", "java", "cpp", "c++", "c", "c", "javascript", "javascript");
    private static final Map<String, String> FILE_NAMES = Map.of(
            "python", "main.py", "java", "Main.java", "cpp", "main.cpp", "c", "main.c", "javascript", "main.js");

    private final ObjectMapper mapper = new ObjectMapper();
    private final RestTemplate client;
    private final String pistonUrl;

    public PistonService(@Value("${piston.url}") String pistonUrl) {
        this.pistonUrl = pistonUrl.replaceFirst("/+$", "");
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(4000);
        factory.setReadTimeout(30000);
        this.client = new RestTemplate(factory);
    }

    RestTemplate client() {
        return client;
    }

    @Override
    public JsonNode submitAndWait(String code, String language, String stdin) {
        String key = language.toLowerCase(Locale.ROOT);
        if (!LANGUAGES.containsKey(key)) throw new IllegalArgumentException("Unsupported language: " + language);

        Map<String, Object> request = Map.of(
                "language", LANGUAGES.get(key),
                "version", "*",
                "files", List.of(Map.of("name", FILE_NAMES.get(key), "content", code)),
                "stdin", stdin,
                "compile_timeout", 10000,
                "run_timeout", 3000,
                "run_cpu_time", 2000,
                "run_memory_limit", 256000000);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        ResponseEntity<String> response = client.postForEntity(
                pistonUrl + "/api/v2/execute",
                new HttpEntity<>(mapper.writeValueAsString(request), headers), String.class);
        try {
            JsonNode result = mapper.readTree(response.getBody());
            JsonNode compile = result.path("compile");
            JsonNode run = result.path("run");
            if ("XX".equals(compile.path("status").asText("")) || "XX".equals(run.path("status").asText(""))) {
                throw new RestClientException("Piston reported an internal error");
            }
            if (!compile.isMissingNode() && failed(compile)) {
                return asJudgeResult(6, "Compilation Error", "", "",
                        compile.path("output").asText(""), compile.path("message").asText(""));
            }
            if (run.isMissingNode()) throw new RestClientException("Piston returned no run result");
            String status = run.path("status").asText("");
            String verdict = "Accepted";
            int statusId = 3;
            if ("TO".equals(status)) {
                statusId = 5;
                verdict = "Time Limit Exceeded";
            } else if ("OL".equals(status) || "EL".equals(status)) {
                statusId = 11;
                verdict = "Output Limit Exceeded";
            } else if (failed(run)) {
                statusId = 11;
                verdict = "Runtime Error (NZEC)";
            }
            return asJudgeResult(statusId, verdict, run.path("stdout").asText(""),
                    run.path("stderr").asText(""), "", run.path("message").asText(""));
        } catch (tools.jackson.core.JacksonException error) {
            throw new RestClientException("Piston returned malformed JSON", error);
        }
    }

    private boolean failed(JsonNode stage) {
        JsonNode code = stage.path("code");
        JsonNode signal = stage.path("signal");
        JsonNode status = stage.path("status");
        return (!code.isMissingNode() && !code.isNull() && code.asInt(-1) != 0)
                || (!signal.isMissingNode() && !signal.isNull())
                || (!status.isMissingNode() && !status.isNull());
    }

    private ObjectNode asJudgeResult(int id, String description, String stdout,
                                      String stderr, String compileOutput, String message) {
        ObjectNode result = mapper.createObjectNode();
        ObjectNode status = result.putObject("status");
        status.put("id", id);
        status.put("description", description);
        result.put("stdout", encode(stdout));
        result.put("stderr", encode(stderr));
        result.put("compile_output", encode(compileOutput));
        result.put("message", encode(message));
        return result;
    }

    private String encode(String value) {
        return Base64.getEncoder().encodeToString(value.getBytes(StandardCharsets.UTF_8));
    }
}
