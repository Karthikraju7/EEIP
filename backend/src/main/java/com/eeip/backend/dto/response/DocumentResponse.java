package com.eeip.backend.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
@AllArgsConstructor
public class DocumentResponse {
    private Long id;
    private String documentName;
    private String fileType;
    private LocalDateTime uploadedAt;
}