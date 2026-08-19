package com.eeip.backend.repository;

import com.eeip.backend.entity.Document;
import com.eeip.backend.entity.Project;
import com.eeip.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DocumentRepository extends JpaRepository<Document, Long> {
    List<Document> findByProject(Project project);
    long countByProject(Project project);
    Optional<Document> findByIdAndProject_User(Long id, User user);
}