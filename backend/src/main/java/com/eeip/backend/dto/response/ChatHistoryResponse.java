package com.eeip.backend.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
@AllArgsConstructor
public class ChatHistoryResponse {
    private String question;
    private String answer;
    private String referencedDocument;
    private LocalDateTime timestamp;
}