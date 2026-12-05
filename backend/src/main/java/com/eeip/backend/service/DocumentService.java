package com.eeip.backend.service;

import com.eeip.backend.dto.ai.AIIngestResponse;
import com.eeip.backend.dto.response.DocumentResponse;
import com.eeip.backend.entity.CleanupTask;
import com.eeip.backend.entity.CleanupTaskType;
import com.eeip.backend.entity.Document;
import com.eeip.backend.entity.DocumentFamily;
import com.eeip.backend.entity.DocumentStatus;
import com.eeip.backend.entity.Project;
import com.eeip.backend.entity.User;
import com.eeip.backend.exception.BadRequestException;
import com.eeip.backend.exception.ResourceNotFoundException;
import com.eeip.backend.exception.UnsupportedFileTypeException;
import com.eeip.backend.repository.CleanupTaskRepository;
import com.eeip.backend.repository.DocumentFamilyRepository;
import com.eeip.backend.repository.DocumentRepository;
import com.eeip.backend.repository.UserRepository;
import com.eeip.backend.dto.ai.AICompareResponse;
import com.eeip.backend.dto.response.VersionChangesResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;


@Slf4j
@Service
@RequiredArgsConstructor
public class DocumentService {

    private final AIService aiService;
    private final DocumentRepository documentRepository;
    private final DocumentFamilyRepository familyRepository;
    private final ProjectService projectService;
    private final UserRepository userRepository;
    private final CleanupTaskRepository cleanupTaskRepository;
    private final TransactionTemplate transactionTemplate;

    @Value("${app.upload-dir}")
    private String uploadDir;

    private static final Set<String> ALLOWED_TYPES = Set.of("PDF", "DOCX", "TXT");
    private static final int MAX_NOTE_LENGTH = 500;

    public DocumentResponse uploadDocument(Long projectId, MultipartFile file, String email) {
        Project project = projectService.getProjectEntity(projectId, email);
        String name = validateFile(file);

        if (nameTakenOutsideFamily(project, name, null)) {
            throw new BadRequestException(
                    "A document named \"" + name + "\" already exists. Use \"New version\" on it instead.");
        }

        return storeAndIndex(project, null, file, name, null);
    }

    public DocumentResponse uploadNewVersion(Long documentId, MultipartFile file, String changeNote, String email) {
        Document existing = getDocumentEntity(documentId, email);
        DocumentFamily family = existing.getFamily();
        Project project = existing.getProject();
        String name = validateFile(file);

        if (nameTakenOutsideFamily(project, name, family.getId())) {
            throw new BadRequestException(
                    "Another document in this project is already named \"" + name + "\".");
        }

        return storeAndIndex(project, family, file, name, cleanNote(changeNote));
    }

    public DocumentResponse retryIndexing(Long documentId, String email) {
        Document document = getDocumentEntity(documentId, email);

        if (document.getStatus() == DocumentStatus.INDEXED) {
            throw new BadRequestException("Document is already indexed");
        }

        try {
            aiService.deleteDocument(document.getProject().getId(), documentId);
        } catch (RuntimeException e) {
            log.error("Reset before retry failed for document {}", documentId, e);
            markFailed(document, "Could not reset old index entries. Try again later.");
            return toResponse(document, null);
        }

        document.setStatus(DocumentStatus.PENDING);
        document.setFailureReason(null);
        documentRepository.save(document);

        indexDocument(document);
        return toResponse(reload(document), null);
    }

    public List<DocumentResponse> getDocumentsForProject(Long projectId, String email) {
        Project project = projectService.getProjectEntity(projectId, email);

        return documentRepository.findByProjectAndStatusNot(project, DocumentStatus.DELETING).stream()
                .collect(Collectors.groupingBy(d -> d.getFamily().getId(), TreeMap::new, Collectors.toList()))
                .values().stream()
                .map(this::toFamilyResponse)
                .toList();
    }

    public DocumentResponse getDocument(Long documentId, String email) {
        return toResponse(getDocumentEntity(documentId, email), null);
    }

    public VersionChangesResponse compareWithPrevious(Long documentId, String email) {
        Document current = getDocumentEntity(documentId, email);

        Document previous = documentRepository
                .findByFamilyAndStatusNot(current.getFamily(), DocumentStatus.DELETING).stream()
                .filter(d -> d.getVersionNumber() < current.getVersionNumber())
                .max(Comparator.comparingInt(Document::getVersionNumber))
                .orElseThrow(() -> new BadRequestException(
                        "This is the first version, so there is nothing to compare it with"));

        if (!Files.exists(Paths.get(previous.getFilePath())) || !Files.exists(Paths.get(current.getFilePath()))) {
            throw new ResourceNotFoundException("A version file is missing on disk");
        }

        try {
            AICompareResponse result = aiService.compareDocuments(
                    previous.getDocumentName(), previous.getVersionNumber(), previous.getFilePath(),
                    current.getDocumentName(), current.getVersionNumber(), current.getFilePath());

            return VersionChangesResponse.builder()
                    .fromVersion(previous.getVersionNumber())
                    .toVersion(current.getVersionNumber())
                    .summary(result.getSummary())
                    .changedSections(result.getChangedSections())
                    .truncated(result.isTruncated())
                    .build();
        } catch (RuntimeException e) {
            log.error("Version comparison failed for document {}", documentId, e);
            throw new BadRequestException("Could not compare these versions. Please try again.");
        }
    }

    public Document getDocumentEntity(Long documentId, String email) {
        User user = getUser(email);
        return documentRepository.findByIdAndProject_UserAndStatusNot(documentId, user, DocumentStatus.DELETING)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found"));
    }

    public Resource loadFileAsResource(Long documentId, String email) {
        Document document = getDocumentEntity(documentId, email);
        try {
            Path path = Paths.get(document.getFilePath());
            Resource resource = new UrlResource(path.toUri());
            if (!resource.exists()) {
                throw new ResourceNotFoundException("File not found on disk");
            }
            return resource;
        } catch (MalformedURLException e) {
            throw new ResourceNotFoundException("File not found on disk");
        }
    }

    @Transactional
    public void deleteDocument(Long documentId, String email) {
        Document document = getDocumentEntity(documentId, email);

        for (Document version : documentRepository.findByFamilyAndStatusNot(
                document.getFamily(), DocumentStatus.DELETING)) {
            version.setStatus(DocumentStatus.DELETING);
            documentRepository.save(version);

            cleanupTaskRepository.save(CleanupTask.builder()
                    .taskType(CleanupTaskType.DELETE_DOCUMENT)
                    .projectId(version.getProject().getId())
                    .documentId(version.getId())
                    .build());
        }
    }

    private DocumentResponse storeAndIndex(Project project, DocumentFamily family,
                                           MultipartFile file, String name, String changeNote) {
        String extension = getExtension(name).toUpperCase();
        Path targetPath = storeFile(file, name);

        Document document;
        DocumentFamily createdFamily = null;
        try {
            DocumentFamily target = family;
            if (target == null) {
                target = familyRepository.save(DocumentFamily.builder().project(project).build());
                createdFamily = target;
            }

            document = documentRepository.save(Document.builder()
                    .project(project)
                    .family(target)
                    .versionNumber(documentRepository.findMaxVersionNumber(target) + 1)
                    .current(false)
                    .changeNote(changeNote)
                    .documentName(name)
                    .filePath(targetPath.toString())
                    .fileType(extension)
                    .build());
        } catch (RuntimeException e) {
            try {
                Files.deleteIfExists(targetPath);
            } catch (IOException ignored) {
            }
            if (createdFamily != null) {
                try {
                    familyRepository.delete(createdFamily);
                } catch (RuntimeException ignored) {
                }
            }
            throw e;
        }

        indexDocument(document);
        return toResponse(reload(document), null);
    }

    private void indexDocument(Document document) {
        try {
            AIIngestResponse result = aiService.ingestDocument(
                    document.getProject().getId(),
                    document.getId(),
                    document.getDocumentName(),
                    document.getFilePath()
            );

            if (result == null || result.getChunksIndexed() <= 0) {
                markFailed(document, "No readable text found in this document");
                return;
            }

            document.setStatus(DocumentStatus.INDEXED);
            document.setFailureReason(null);
            documentRepository.save(document);
        } catch (RuntimeException e) {
            log.error("Indexing failed for document {}", document.getId(), e);
            markFailed(document, "Indexing failed. You can retry.");
            return;
        }

        promoteIfNewest(document);
    }

    private void promoteIfNewest(Document document) {
        DocumentFamily family = document.getFamily();

        transactionTemplate.executeWithoutResult(status -> {
            List<Document> versions = documentRepository.findByFamily(family);

            int currentVersion = versions.stream()
                    .filter(Document::isCurrent)
                    .mapToInt(Document::getVersionNumber)
                    .max()
                    .orElse(0);

            if (document.getVersionNumber() <= currentVersion) {
                return;
            }

            for (Document version : versions) {
                version.setCurrent(version.getId().equals(document.getId()));
            }
            documentRepository.saveAll(versions);
        });
    }

    private void markFailed(Document document, String reason) {
        document.setStatus(DocumentStatus.FAILED);
        document.setFailureReason(reason.length() > 500 ? reason.substring(0, 500) : reason);
        documentRepository.save(document);
    }

    private Document reload(Document document) {
        return documentRepository.findById(document.getId()).orElse(document);
    }

    private String validateFile(MultipartFile file) {
        if (file.isEmpty()) {
            throw new BadRequestException("File is empty");
        }
        String name = cleanFileName(file.getOriginalFilename());
        if (!ALLOWED_TYPES.contains(getExtension(name).toUpperCase())) {
            throw new UnsupportedFileTypeException("Only PDF, DOCX, and TXT are supported");
        }
        return name;
    }

    private boolean nameTakenOutsideFamily(Project project, String name, Long familyId) {
        return documentRepository.findByProjectAndStatusNot(project, DocumentStatus.DELETING).stream()
                .anyMatch(d -> d.getDocumentName().equalsIgnoreCase(name)
                        && (familyId == null || !d.getFamily().getId().equals(familyId)));
    }

    private Path storeFile(MultipartFile file, String name) {
        try {
            Path uploadPath = Paths.get(uploadDir);
            Files.createDirectories(uploadPath);
            Path targetPath = uploadPath.resolve(UUID.randomUUID() + "_" + name);
            Files.copy(file.getInputStream(), targetPath);
            return targetPath;
        } catch (IOException e) {
            throw new RuntimeException("Failed to store file", e);
        }
    }

    private String cleanNote(String note) {
        if (note == null || note.isBlank()) {
            return null;
        }
        String trimmed = note.trim();
        return trimmed.length() > MAX_NOTE_LENGTH ? trimmed.substring(0, MAX_NOTE_LENGTH) : trimmed;
    }

    private String cleanFileName(String name) {
        if (name == null || name.isBlank()) {
            throw new BadRequestException("File name is missing");
        }
        String base = name.substring(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1);
        base = base.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
        if (base.isEmpty() || base.equals(".") || base.equals("..")) {
            throw new BadRequestException("Invalid file name");
        }
        return base;
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private String getExtension(String filename) {
        if (filename == null || !filename.contains(".")) {
            return "";
        }
        return filename.substring(filename.lastIndexOf('.') + 1);
    }

    private DocumentResponse toFamilyResponse(List<Document> documents) {
        List<Document> sorted = documents.stream()
                .sorted(Comparator.comparingInt(Document::getVersionNumber).reversed())
                .toList();

        List<DocumentResponse> versions = sorted.stream()
                .map(d -> toResponse(d, null))
                .toList();

        return toResponse(sorted.get(0), versions);
    }

    private DocumentResponse toResponse(Document document, List<DocumentResponse> versions) {
        return DocumentResponse.builder()
                .id(document.getId())
                .familyId(document.getFamily().getId())
                .documentName(document.getDocumentName())
                .fileType(document.getFileType())
                .uploadedAt(document.getUploadedAt())
                .status(document.getStatus())
                .failureReason(document.getFailureReason())
                .versionNumber(document.getVersionNumber())
                .current(document.isCurrent())
                .changeNote(document.getChangeNote())
                .versions(versions)
                .build();
    }
}