package com.eeip.backend.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
@AllArgsConstructor
public class ProjectResponse {
    private Long id;
    private String projectName;
    private String description;
    private long documentCount;
    private long conversationCount;
    private LocalDateTime createdAt;
}