package com.eeip.backend.dto.response;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class GapAnalysisResponse {

    @JsonAlias("requirements_document")
    private String requirementsDocument;

    @JsonAlias("total_requirements")
    private int totalRequirements;

    private int covered;
    private int ambiguous;

    @JsonAlias("possible_gaps")
    private int possibleGaps;

    private boolean truncated;
    private List<GapResult> results;

    @Getter
    @Setter
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class GapResult {
        private String requirement;
        private String status;
        private String explanation;

        @JsonAlias("searched_again")
        private boolean searchedAgain;

        private List<GapEvidence> evidence;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class GapEvidence {
        @JsonAlias("document_name")
        private String documentName;

        private Integer version;
        private Integer page;
        private String excerpt;
    }
}