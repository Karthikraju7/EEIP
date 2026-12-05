package com.eeip.backend.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VersionChangesResponse {
    private int fromVersion;
    private int toVersion;
    private String summary;
    private int changedSections;
    private boolean truncated;
}