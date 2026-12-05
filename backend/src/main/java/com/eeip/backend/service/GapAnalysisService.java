package com.eeip.backend.service;

import com.eeip.backend.dto.ai.AIQueryDocument;
import com.eeip.backend.dto.response.GapAnalysisResponse;
import com.eeip.backend.entity.Document;
import com.eeip.backend.entity.DocumentStatus;
import com.eeip.backend.entity.Project;
import com.eeip.backend.exception.BadRequestException;
import com.eeip.backend.exception.ResourceNotFoundException;
import com.eeip.backend.repository.DocumentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class GapAnalysisService {

    private final AIService aiService;
    private final DocumentRepository documentRepository;
    private final DocumentService documentService;
    private final ProjectService projectService;

    public GapAnalysisResponse analyze(Long projectId, Long requirementsDocumentId, String email) {
        Project project = projectService.getProjectEntity(projectId, email);

        Document selected = documentService.getDocumentEntity(requirementsDocumentId, email);
        if (!selected.getProject().getId().equals(projectId)) {
            throw new ResourceNotFoundException("Document not found");
        }

        Long familyId = selected.getFamily().getId();

        Document requirements = documentRepository
                .findByFamilyAndStatusNot(selected.getFamily(), DocumentStatus.DELETING).stream()
                .filter(Document::isCurrent)
                .findFirst()
                .orElseThrow(() -> new BadRequestException("This document has no indexed version yet"));

        List<AIQueryDocument> evidence = documentRepository
                .findByProjectAndCurrentTrueAndStatus(project, DocumentStatus.INDEXED).stream()
                .filter(d -> !d.getFamily().getId().equals(familyId))
                .map(d -> new AIQueryDocument(d.getId().toString(), d.getVersionNumber()))
                .toList();

        if (evidence.isEmpty()) {
            throw new BadRequestException("Upload and index at least one more document to check against");
        }

        if (!Files.exists(Paths.get(requirements.getFilePath()))) {
            throw new ResourceNotFoundException("The requirements file is missing on disk");
        }

        try {
            return aiService.analyzeGaps(
                    projectId,
                    requirements.getDocumentName(),
                    requirements.getVersionNumber(),
                    requirements.getFilePath(),
                    evidence);
        } catch (RuntimeException e) {
            log.error("Gap analysis failed for project {}", projectId, e);
            throw new BadRequestException("Could not run the analysis. Please try again.");
        }
    }
}