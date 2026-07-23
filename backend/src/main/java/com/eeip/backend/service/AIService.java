package com.eeip.backend.service;

import com.eeip.backend.dto.ai.AIQueryRequest;
import com.eeip.backend.dto.ai.AIQueryResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;

@Service
@RequiredArgsConstructor
public class AIService {

    private final WebClient aiWebClient;

    public void ingestDocument(Long projectId,
                               Long documentId,
                               String documentName,
                               String filePath) {

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();

        body.add("project_id", projectId.toString());
        body.add("document_id", documentId.toString());
        body.add("document_name", documentName);
        body.add("file", new FileSystemResource(filePath));

        aiWebClient.post()
                .uri("/ingest")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(BodyInserters.fromMultipartData(body))
                .retrieve()
                .bodyToMono(Void.class)
                .block();
    }

    public AIQueryResponse query(Long projectId,
                                 String question) {

        return aiWebClient.post()
                .uri("/query")
                .bodyValue(new AIQueryRequest(
                        projectId.toString(),
                        question
                ))
                .retrieve()
                .bodyToMono(AIQueryResponse.class)
                .block();
    }

    public void deleteDocument(Long documentId) {

        aiWebClient.delete()
                .uri("/documents/{id}", documentId)
                .retrieve()
                .bodyToMono(Void.class)
                .block();
    }

}