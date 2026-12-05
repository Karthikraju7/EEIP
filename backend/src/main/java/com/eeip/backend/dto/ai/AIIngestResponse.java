package com.eeip.backend.dto.ai;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class AIIngestResponse {

    @JsonProperty("document_id")
    private String documentId;

    @JsonProperty("chunks_indexed")
    private int chunksIndexed;
}