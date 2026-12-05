package com.eeip.backend.repository;

import com.eeip.backend.entity.Document;
import com.eeip.backend.entity.DocumentFamily;
import com.eeip.backend.entity.DocumentStatus;
import com.eeip.backend.entity.Project;
import com.eeip.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DocumentRepository extends JpaRepository<Document, Long> {
    List<Document> findByProject(Project project);
    List<Document> findByProject_Id(Long projectId);
    long countByProject(Project project);
    Optional<Document> findByIdAndProject_User(Long id, User user);

    List<Document> findByProjectAndStatusNot(Project project, DocumentStatus status);
    long countByProjectAndStatusNot(Project project, DocumentStatus status);
    Optional<Document> findByIdAndProject_UserAndStatusNot(Long id, User user, DocumentStatus status);

    List<Document> findByFamily(DocumentFamily family);
    List<Document> findByFamilyAndStatusNot(DocumentFamily family, DocumentStatus status);
    List<Document> findByProjectAndCurrentTrueAndStatus(Project project, DocumentStatus status);
    long countByFamily_Id(Long familyId);

    @Query("select coalesce(max(d.versionNumber), 0) from Document d where d.family = :family")
    int findMaxVersionNumber(@Param("family") DocumentFamily family);

    @Query("select count(distinct d.family.id) from Document d where d.project = :project and d.status <> :status")
    long countFamiliesByProjectAndStatusNot(@Param("project") Project project, @Param("status") DocumentStatus status);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Document d set d.status = :status where d.project = :project")
    int updateStatusByProject(@Param("project") Project project, @Param("status") DocumentStatus status);

    @Modifying
    @Query("delete from Document d where d.project.id = :projectId")
    void deleteAllByProjectId(@Param("projectId") Long projectId);
}