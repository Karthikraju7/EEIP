package com.eeip.backend.repository;

import com.eeip.backend.entity.Conversation;
import com.eeip.backend.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {

    List<Conversation> findByProjectOrderByTimestampAsc(Project project);

    long countByProject(Project project);

    @Modifying
    @Query("delete from Conversation c where c.project.id = :projectId")
    void deleteAllByProjectId(@Param("projectId") Long projectId);
}