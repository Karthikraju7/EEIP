package com.eeip.backend.service;

import com.eeip.backend.dto.request.ProjectRequest;
import com.eeip.backend.dto.response.ProjectResponse;
import com.eeip.backend.entity.DocumentStatus;
import com.eeip.backend.entity.Project;
import com.eeip.backend.entity.ProjectStatus;
import com.eeip.backend.entity.User;
import com.eeip.backend.exception.ResourceNotFoundException;
import com.eeip.backend.repository.ConversationRepository;
import com.eeip.backend.repository.DocumentRepository;
import com.eeip.backend.repository.ProjectRepository;
import com.eeip.backend.repository.UserRepository;
import com.eeip.backend.entity.CleanupTask;
import com.eeip.backend.entity.CleanupTaskType;
import com.eeip.backend.repository.CleanupTaskRepository;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final DocumentRepository documentRepository;
    private final ConversationRepository conversationRepository;
    private final CleanupTaskRepository cleanupTaskRepository;

    public List<ProjectResponse> getAllProjects(String email) {
        User user = getUser(email);
        return projectRepository.findByUserAndStatus(user, ProjectStatus.ACTIVE).stream()
                .map(this::toResponse)
                .toList();
    }

    public ProjectResponse getProject(Long projectId, String email) {
        return toResponse(getProjectEntity(projectId, email));
    }

    public ProjectResponse createProject(ProjectRequest request, String email) {
        User user = getUser(email);
        Project project = Project.builder()
                .user(user)
                .projectName(request.getProjectName())
                .description(request.getDescription())
                .build();
        projectRepository.save(project);
        return toResponse(project);
    }

    public ProjectResponse updateProject(Long projectId, ProjectRequest request, String email) {
        Project project = getProjectEntity(projectId, email);
        project.setProjectName(request.getProjectName());
        project.setDescription(request.getDescription());
        projectRepository.save(project);
        return toResponse(project);
    }

    @Transactional
    public void deleteProject(Long projectId, String email) {
        Project project = getProjectEntity(projectId, email);

        project.setStatus(ProjectStatus.DELETING);
        projectRepository.save(project);
        documentRepository.updateStatusByProject(project, DocumentStatus.DELETING);

        cleanupTaskRepository.save(CleanupTask.builder()
                .taskType(CleanupTaskType.DELETE_PROJECT)
                .projectId(projectId)
                .build());
    }

    public Project getProjectEntity(Long projectId, String email) {
        User user = getUser(email);
        return projectRepository.findByIdAndUserAndStatus(projectId, user, ProjectStatus.ACTIVE)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private ProjectResponse toResponse(Project project) {
        return ProjectResponse.builder()
                .id(project.getId())
                .projectName(project.getProjectName())
                .description(project.getDescription())
                .documentCount(documentRepository.countFamiliesByProjectAndStatusNot(project, DocumentStatus.DELETING))
                .conversationCount(conversationRepository.countByProject(project))
                .createdAt(project.getCreatedAt())
                .build();
    }
}