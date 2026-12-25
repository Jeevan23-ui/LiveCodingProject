package com.Darshan.interview_service.service;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Service
@ConditionalOnProperty(name = "runner.provider", havingValue = "judge0", matchIfMissing = true)
public class Judge0Service implements CodeRunnerService {

    private final RestTemplate restTemplate;
    private final ObjectMapper mapper = new ObjectMapper();

    private final String judge0Url;

    public Judge0Service(@Value("${judge0.url}") String judge0Url) {
        this.judge0Url = judge0Url.replaceFirst("/+$", "");
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(4000);
        factory.setReadTimeout(8000);
        this.restTemplate = new RestTemplate(factory);
    }

    RestTemplate client() {
        return restTemplate;
    }

    private static final Map<String, Integer> LANGUAGE_IDS = Map.of(
            "java", 62,
            "python", 71,
            "cpp", 54,
            "c", 50,
            "javascript", 63
    );

    @Override
    public JsonNode submitAndWait(String code, String language, String stdin) {
        Integer languageId = LANGUAGE_IDS.get(language.toLowerCase(Locale.ROOT));
        if (languageId == null) {
            throw new IllegalArgumentException("Unsupported language: " + language);
        }

        // Step 1: submit the code, get back a token
        Map<String, Object> bodyMap = new LinkedHashMap<>();
        bodyMap.put("source_code", Base64.getEncoder().encodeToString(code.getBytes(StandardCharsets.UTF_8)));
        bodyMap.put("language_id", languageId);
        bodyMap.put("enable_network", false);
        bodyMap.put("cpu_time_limit", 2);
        bodyMap.put("wall_time_limit", 5);
        bodyMap.put("memory_limit", 128000);
        bodyMap.put("max_file_size", 1024);
        bodyMap.put("stdin", Base64.getEncoder().encodeToString(stdin.getBytes(StandardCharsets.UTF_8)));

        String jsonBody = mapper.writeValueAsString(bodyMap);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<String> submitRequest = new HttpEntity<>(jsonBody, headers);
        String submitUrl = judge0Url + "/submissions?base64_encoded=true";

        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(20);
        ResponseEntity<String> submitResponse = restTemplate.postForEntity(submitUrl, submitRequest, String.class);
        String token = readResponse(submitResponse).path("token").asText("");
        if (!token.matches("[a-zA-Z0-9_-]+")) {
            throw new RestClientException("Judge0 did not return a submission token");
        }

        // Step 2: poll for the result — try up to 10 times, waiting 1 second between each
        String resultUrl = judge0Url + "/submissions/" + token + "?base64_encoded=true";
        for (int i = 0; i < 10 && System.nanoTime() - deadline < 0; i++) {
            try {
                Thread.sleep(1000);
            } catch (InterruptedException error) {
                Thread.currentThread().interrupt();
                throw new RestClientException("Judge0 polling was interrupted", error);
            }

            ResponseEntity<String> pollResponse = restTemplate.getForEntity(resultUrl, String.class);
            JsonNode result = readResponse(pollResponse);

            JsonNode status = result.path("status");
            int statusId = status.path("id").asInt(-1);
            if (statusId < 1 || statusId == 13 || status.path("description").asText("").isBlank()) {
                throw new RestClientException("Judge0 returned an unavailable or invalid execution status");
            }
            // status_id 1 = In Queue, 2 = Processing — keep polling
            // anything else means it's finished (Accepted, error, etc.)
            if (statusId != 1 && statusId != 2) {
                return result;
            }
        }

        throw new RestClientException("Judge0 execution timed out after polling");
    }

    private JsonNode readResponse(ResponseEntity<String> response) {
        String body = response.getBody();
        if (body == null || body.isBlank()) throw new RestClientException("Judge0 returned an empty response");
        try {
            return mapper.readTree(body);
        } catch (tools.jackson.core.JacksonException error) {
            throw new RestClientException("Judge0 returned malformed JSON", error);
        }
    }
}
