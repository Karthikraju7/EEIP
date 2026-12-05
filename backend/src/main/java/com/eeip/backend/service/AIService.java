package com.eeip.backend.service;

import com.eeip.backend.dto.ai.AIIngestResponse;
import com.eeip.backend.dto.ai.AIQueryRequest;
import com.eeip.backend.dto.ai.AIQueryResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import com.eeip.backend.dto.ai.AIQueryDocument;
import java.util.List;
import com.eeip.backend.dto.ai.AICompareResponse;
import com.eeip.backend.dto.response.GapAnalysisResponse;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.time.Duration;

@Service
@RequiredArgsConstructor
public class AIService {

    private static final Duration INGEST_TIMEOUT = Duration.ofSeconds(180);
    private static final Duration QUERY_TIMEOUT = Duration.ofSeconds(60);
    private static final Duration DELETE_TIMEOUT = Duration.ofSeconds(30);
    private static final Duration COMPARE_TIMEOUT = Duration.ofSeconds(120);
    private static final Duration GAP_TIMEOUT = Duration.ofSeconds(300);

    private final WebClient aiWebClient;
    private final ObjectMapper objectMapper;

    public AIIngestResponse ingestDocument(Long projectId,
                                           Long documentId,
                                           String documentName,
                                           String filePath) {

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();

        body.add("project_id", projectId.toString());
        body.add("document_id", documentId.toString());
        body.add("document_name", documentName);
        body.add("file", new FileSystemResource(filePath));

        return aiWebClient.post()
                .uri("/ingest")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(BodyInserters.fromMultipartData(body))
                .retrieve()
                .bodyToMono(AIIngestResponse.class)
                .block(INGEST_TIMEOUT);
    }

    public AIQueryResponse query(Long projectId, String question, List<AIQueryDocument> documents) {

        return aiWebClient.post()
                .uri("/query")
                .bodyValue(new AIQueryRequest(
                        projectId.toString(),
                        question,
                        documents
                ))
                .retrieve()
                .bodyToMono(AIQueryResponse.class)
                .block(QUERY_TIMEOUT);
    }

    public void deleteDocument(Long projectId, Long documentId) {

        aiWebClient.delete()
                .uri(uriBuilder -> uriBuilder
                        .path("/documents/{id}")
                        .queryParam("project_id", projectId)
                        .build(documentId))
                .retrieve()
                .bodyToMono(Void.class)
                .block(DELETE_TIMEOUT);
    }

    public void deleteProject(Long projectId) {

        aiWebClient.delete()
                .uri("/projects/{id}/vectors", projectId)
                .retrieve()
                .bodyToMono(Void.class)
                .block(DELETE_TIMEOUT);
    }

    public AICompareResponse compareDocuments(String oldName, int oldVersion, String oldPath,
                                              String newName, int newVersion, String newPath) {

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();

        body.add("old_name", oldName);
        body.add("old_version", String.valueOf(oldVersion));
        body.add("old_file", new FileSystemResource(oldPath));
        body.add("new_name", newName);
        body.add("new_version", String.valueOf(newVersion));
        body.add("new_file", new FileSystemResource(newPath));

        return aiWebClient.post()
                .uri("/compare")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(BodyInserters.fromMultipartData(body))
                .retrieve()
                .bodyToMono(AICompareResponse.class)
                .block(COMPARE_TIMEOUT);
    }

    public GapAnalysisResponse analyzeGaps(Long projectId, String requirementsName, int requirementsVersion,
                                           String requirementsPath, List<AIQueryDocument> documents) {

        String documentsJson;
        try {
            documentsJson = objectMapper.writeValueAsString(documents);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Could not build the document list", e);
        }

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();

        body.add("project_id", projectId.toString());
        body.add("requirements_name", requirementsName);
        body.add("requirements_version", String.valueOf(requirementsVersion));
        body.add("documents", documentsJson);
        body.add("requirements_file", new FileSystemResource(requirementsPath));

        return aiWebClient.post()
                .uri("/gap-analysis")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(BodyInserters.fromMultipartData(body))
                .retrieve()
                .bodyToMono(GapAnalysisResponse.class)
                .block(GAP_TIMEOUT);
    }
}