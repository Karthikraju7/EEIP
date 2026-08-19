package com.eeip.backend.service;

import com.eeip.backend.dto.response.DocumentResponse;
import com.eeip.backend.entity.Document;
import com.eeip.backend.entity.Project;
import com.eeip.backend.entity.User;
import com.eeip.backend.exception.ResourceNotFoundException;
import com.eeip.backend.exception.UnsupportedFileTypeException;
import com.eeip.backend.repository.DocumentRepository;
import com.eeip.backend.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DocumentService {

    private final AIService aiService;
    private final DocumentRepository documentRepository;
    private final ProjectService projectService;
    private final UserRepository userRepository;

    @Value("${app.upload-dir}")
    private String uploadDir;

    private static final Set<String> ALLOWED_TYPES = Set.of("PDF", "DOCX", "TXT");

    public DocumentResponse uploadDocument(Long projectId, MultipartFile file, String email) {
        Project project = projectService.getProjectEntity(projectId, email);

        String originalName = file.getOriginalFilename();
        String extension = getExtension(originalName).toUpperCase();

        if (!ALLOWED_TYPES.contains(extension)) {
            throw new UnsupportedFileTypeException("Only PDF, DOCX, and TXT are supported");
        }

        try {
            Path uploadPath = Paths.get(uploadDir);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            String storedName = UUID.randomUUID() + "_" + originalName;
            Path targetPath = uploadPath.resolve(storedName);
            Files.copy(file.getInputStream(), targetPath);

            Document document = Document.builder()
                    .project(project)
                    .documentName(originalName)
                    .filePath(targetPath.toString())
                    .fileType(extension)
                    .build();

            documentRepository.save(document);

            // Send document to FastAPI for indexing
            aiService.ingestDocument(
                    project.getId(),
                    document.getId(),
                    document.getDocumentName(),
                    document.getFilePath()
            );

            return toResponse(document);
        } catch (IOException e) {
            throw new RuntimeException("Failed to store file", e);
        }
    }

    public List<DocumentResponse> getDocumentsForProject(Long projectId, String email) {
        Project project = projectService.getProjectEntity(projectId, email);
        return documentRepository.findByProject(project).stream()
                .map(this::toResponse)
                .toList();
    }

    public DocumentResponse getDocument(Long documentId, String email) {
        User user = getUser(email);
        Document document = documentRepository.findByIdAndProject_User(documentId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found"));
        return toResponse(document);
    }

    public Document getDocumentEntity(Long documentId, String email) {
        User user = getUser(email);
        return documentRepository.findByIdAndProject_User(documentId, user)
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

    public void deleteDocument(Long documentId, String email) {
        Document document = getDocumentEntity(documentId, email);

        try {
            Files.deleteIfExists(Paths.get(document.getFilePath()));
        } catch (IOException ignored) {
        }

        try {
            aiService.deleteDocument(documentId);
        } catch (Exception ignored) {
            // If AI service is down, still delete from DB
        }

        documentRepository.delete(document);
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

    private DocumentResponse toResponse(Document document) {
        return DocumentResponse.builder()
                .id(document.getId())
                .documentName(document.getDocumentName())
                .fileType(document.getFileType())
                .uploadedAt(document.getUploadedAt())
                .build();
    }
}