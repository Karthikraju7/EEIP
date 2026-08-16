package com.eeip.backend.repository;

import com.eeip.backend.entity.Conversation;
import com.eeip.backend.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {

    List<Conversation> findByProjectOrderByTimestampAsc(Project project);

    long countByProject(Project project);
}