package com.eeip.backend.service;

import com.eeip.backend.dto.request.ProjectRequest;
import com.eeip.backend.dto.response.ProjectResponse;
import com.eeip.backend.entity.Project;
import com.eeip.backend.entity.User;
import com.eeip.backend.exception.ResourceNotFoundException;
import com.eeip.backend.repository.ConversationRepository;
import com.eeip.backend.repository.DocumentRepository;
import com.eeip.backend.repository.ProjectRepository;
import com.eeip.backend.repository.UserRepository;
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

    public List<ProjectResponse> getAllProjects(String email) {
        User user = getUser(email);
        return projectRepository.findByUser(user).stream()
                .map(this::toResponse)
                .toList();
    }

    public ProjectResponse getProject(Long projectId, String email) {
        User user = getUser(email);
        Project project = projectRepository.findByIdAndUser(projectId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
        return toResponse(project);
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
        User user = getUser(email);
        Project project = projectRepository.findByIdAndUser(projectId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
        project.setProjectName(request.getProjectName());
        project.setDescription(request.getDescription());
        projectRepository.save(project);
        return toResponse(project);
    }

    public void deleteProject(Long projectId, String email) {
        User user = getUser(email);
        Project project = projectRepository.findByIdAndUser(projectId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
        projectRepository.delete(project);
    }

    public Project getProjectEntity(Long projectId, String email) {
        User user = getUser(email);
        return projectRepository.findByIdAndUser(projectId, user)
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
                .documentCount(documentRepository.countByProject(project))
                .conversationCount(conversationRepository.countByProject(project))
                .createdAt(project.getCreatedAt())
                .build();
    }
}