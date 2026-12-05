package com.eeip.backend.controller;

import com.eeip.backend.dto.response.DocumentResponse;
import com.eeip.backend.entity.Document;
import com.eeip.backend.security.UserPrincipal;
import com.eeip.backend.service.DocumentService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import com.eeip.backend.dto.response.VersionChangesResponse;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentService documentService;

    @PostMapping("/api/projects/{projectId}/documents")
    public ResponseEntity<DocumentResponse> upload(@PathVariable Long projectId,
                                                   @RequestParam("file") MultipartFile file,
                                                   @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(documentService.uploadDocument(projectId, file, principal.getUsername()));
    }

    @GetMapping("/api/projects/{projectId}/documents")
    public ResponseEntity<List<DocumentResponse>> getForProject(@PathVariable Long projectId,
                                                                @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(documentService.getDocumentsForProject(projectId, principal.getUsername()));
    }

    @GetMapping("/api/documents/{documentId}")
    public ResponseEntity<DocumentResponse> getDocument(@PathVariable Long documentId,
                                                        @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(documentService.getDocument(documentId, principal.getUsername()));
    }

    @PostMapping("/api/documents/{documentId}/retry")
    public ResponseEntity<DocumentResponse> retry(@PathVariable Long documentId,
                                                  @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(documentService.retryIndexing(documentId, principal.getUsername()));
    }

    @PostMapping("/api/documents/{documentId}/versions")
    public ResponseEntity<DocumentResponse> uploadVersion(@PathVariable Long documentId,
                                                          @RequestParam("file") MultipartFile file,
                                                          @RequestParam(value = "changeNote", required = false) String changeNote,
                                                          @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(documentService.uploadNewVersion(documentId, file, changeNote, principal.getUsername()));
    }

    @GetMapping("/api/documents/{documentId}/changes")
    public ResponseEntity<VersionChangesResponse> changes(@PathVariable Long documentId,
                                                          @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(documentService.compareWithPrevious(documentId, principal.getUsername()));
    }

    @GetMapping("/api/documents/{documentId}/download")
    public ResponseEntity<Resource> download(@PathVariable Long documentId,
                                             @AuthenticationPrincipal UserPrincipal principal) {
        String email = principal.getUsername();
        Document document = documentService.getDocumentEntity(documentId, email);
        Resource resource = documentService.loadFileAsResource(documentId, email);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + document.getDocumentName() + "\"")
                .body(resource);
    }

    @DeleteMapping("/api/documents/{documentId}")
    public ResponseEntity<Void> delete(@PathVariable Long documentId,
                                       @AuthenticationPrincipal UserPrincipal principal) {
        documentService.deleteDocument(documentId, principal.getUsername());
        return ResponseEntity.noContent().build();
    }
}