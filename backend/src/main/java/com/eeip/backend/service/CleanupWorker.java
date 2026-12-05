package com.eeip.backend.service;

import com.eeip.backend.entity.CleanupTask;
import com.eeip.backend.entity.CleanupTaskStatus;
import com.eeip.backend.entity.Document;
import com.eeip.backend.repository.CleanupTaskRepository;
import com.eeip.backend.repository.ConversationRepository;
import com.eeip.backend.repository.DocumentFamilyRepository;
import com.eeip.backend.repository.DocumentRepository;
import com.eeip.backend.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Slf4j
@Component
@RequiredArgsConstructor
public class CleanupWorker {

    private static final int MAX_ATTEMPTS = 8;

    private final CleanupTaskRepository taskRepository;
    private final DocumentRepository documentRepository;
    private final DocumentFamilyRepository familyRepository;
    private final ConversationRepository conversationRepository;
    private final ProjectRepository projectRepository;
    private final AIService aiService;
    private final TransactionTemplate transactionTemplate;

    @Scheduled(fixedDelay = 10_000, initialDelay = 15_000)
    public void run() {
        List<CleanupTask> due = taskRepository
                .findTop20ByStatusAndNextAttemptAtLessThanEqualOrderByNextAttemptAtAsc(
                        CleanupTaskStatus.PENDING, LocalDateTime.now());

        for (CleanupTask task : due) {
            process(task);
        }
    }

    private void process(CleanupTask task) {
        try {
            switch (task.getTaskType()) {
                case DELETE_DOCUMENT -> deleteDocument(task);
                case DELETE_PROJECT -> deleteProject(task);
            }
            task.setStatus(CleanupTaskStatus.DONE);
            task.setLastError(null);
            log.info("Cleanup task {} ({}) done", task.getId(), task.getTaskType());
        } catch (Exception e) {
            int attempts = task.getAttempts() + 1;
            task.setAttempts(attempts);
            task.setLastError(trim(e.toString()));

            if (attempts >= MAX_ATTEMPTS) {
                task.setStatus(CleanupTaskStatus.FAILED);
                log.error("Cleanup task {} gave up after {} attempts", task.getId(), attempts, e);
            } else {
                long delaySeconds = Math.min(30L * (1L << (attempts - 1)), 1800L);
                task.setNextAttemptAt(LocalDateTime.now().plusSeconds(delaySeconds));
                log.warn("Cleanup task {} failed (attempt {}), retry in {}s: {}",
                        task.getId(), attempts, delaySeconds, e.toString());
            }
        }
        taskRepository.save(task);
    }

    private void deleteDocument(CleanupTask task) throws IOException {
        Long documentId = task.getDocumentId();

        aiService.deleteDocument(task.getProjectId(), documentId);

        Optional<Document> document = documentRepository.findById(documentId);
        if (document.isEmpty()) {
            return;
        }

        deleteFile(document.get().getFilePath());

        transactionTemplate.executeWithoutResult(status ->
                documentRepository.findById(documentId).ifPresent(doc -> {
                    Long familyId = doc.getFamily().getId();
                    documentRepository.delete(doc);
                    documentRepository.flush();
                    if (documentRepository.countByFamily_Id(familyId) == 0) {
                        familyRepository.deleteById(familyId);
                    }
                }));
    }

    private void deleteProject(CleanupTask task) throws IOException {
        Long projectId = task.getProjectId();

        aiService.deleteProject(projectId);

        for (Document document : documentRepository.findByProject_Id(projectId)) {
            deleteFile(document.getFilePath());
        }

        transactionTemplate.executeWithoutResult(status -> {
            conversationRepository.deleteAllByProjectId(projectId);
            documentRepository.deleteAllByProjectId(projectId);
            familyRepository.deleteAllByProjectId(projectId);
            projectRepository.findById(projectId).ifPresent(projectRepository::delete);
        });
    }

    private void deleteFile(String path) throws IOException {
        Files.deleteIfExists(Paths.get(path));
    }

    private String trim(String text) {
        return text.length() > 1000 ? text.substring(0, 1000) : text;
    }
}