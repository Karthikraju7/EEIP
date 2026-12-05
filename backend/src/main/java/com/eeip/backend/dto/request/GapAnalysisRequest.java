package com.eeip.backend.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class GapAnalysisRequest {

    @NotNull
    private Long requirementsDocumentId;
}