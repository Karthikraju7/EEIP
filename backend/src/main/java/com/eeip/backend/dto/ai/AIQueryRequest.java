package com.eeip.backend.dto.ai;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class AIQueryRequest {

    private String project_id;
    private String question;
}