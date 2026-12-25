package com.Darshan.interview_service.service;

import tools.jackson.databind.JsonNode;

public interface CodeRunnerService {
    JsonNode submitAndWait(String code, String language, String stdin);
}
