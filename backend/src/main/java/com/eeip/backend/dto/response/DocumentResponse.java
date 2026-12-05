package com.eeip.backend.dto.response;

import com.eeip.backend.entity.DocumentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DocumentResponse {
    private Long id;
    private Long familyId;
    private String documentName;
    private String fileType;
    private LocalDateTime uploadedAt;
    private DocumentStatus status;
    private String failureReason;
    private int versionNumber;
    private boolean current;
    private String changeNote;
    private List<DocumentResponse> versions;
}