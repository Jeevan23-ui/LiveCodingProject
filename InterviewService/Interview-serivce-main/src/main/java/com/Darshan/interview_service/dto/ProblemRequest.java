package com.Darshan.interview_service.dto;

import lombok.Data;

@Data
public class ProblemRequest {
    private String title;
    private String description;
    private String difficulty;
    private String topic;
    private String sampleInput;
    private String sampleOutput;
    private String functionSignature;
    private String driverCode;
    private String starterCodeJava;
    private String driverPrefixJava;
    private String driverSuffixJava;
    private String starterCodeCpp;
    private String driverPrefixCpp;
    private String driverSuffixCpp;
}
