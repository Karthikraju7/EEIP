package com.eeip.backend.repository;

import com.eeip.backend.entity.DocumentFamily;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DocumentFamilyRepository extends JpaRepository<DocumentFamily, Long> {

    @Modifying
    @Query("delete from DocumentFamily f where f.project.id = :projectId")
    void deleteAllByProjectId(@Param("projectId") Long projectId);
}