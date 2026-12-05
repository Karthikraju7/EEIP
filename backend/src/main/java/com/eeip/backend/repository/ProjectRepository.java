package com.eeip.backend.repository;

import com.eeip.backend.entity.Project;
import com.eeip.backend.entity.ProjectStatus;
import com.eeip.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findByUser(User user);
    Optional<Project> findByIdAndUser(Long id, User user);

    List<Project> findByUserAndStatus(User user, ProjectStatus status);
    Optional<Project> findByIdAndUserAndStatus(Long id, User user, ProjectStatus status);
}