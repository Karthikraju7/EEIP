package com.eeip.backend.repository;

import com.eeip.backend.entity.Document;
import com.eeip.backend.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DocumentRepository extends JpaRepository<Document, Long> {
    List<Document> findByProject(Project project);
    long countByProject(Project project);
}