package com.eeip.backend.dto.ai;

import lombok.Data;

@Data
public class AIQueryResponse {

    private String answer;
    private String referenced_document;
}