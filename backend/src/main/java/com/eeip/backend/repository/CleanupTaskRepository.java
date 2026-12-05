package com.eeip.backend.repository;

import com.eeip.backend.entity.CleanupTask;
import com.eeip.backend.entity.CleanupTaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface CleanupTaskRepository extends JpaRepository<CleanupTask, Long> {
    List<CleanupTask> findTop20ByStatusAndNextAttemptAtLessThanEqualOrderByNextAttemptAtAsc(
            CleanupTaskStatus status, LocalDateTime now);
}