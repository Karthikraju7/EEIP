package com.eeip.backend.service;

import com.eeip.backend.dto.ai.AIQueryDocument;
import com.eeip.backend.dto.ai.AIQueryResponse;
import com.eeip.backend.dto.request.ChatRequest;
import com.eeip.backend.dto.response.ChatHistoryResponse;
import com.eeip.backend.dto.response.ChatResponse;
import com.eeip.backend.entity.Conversation;
import com.eeip.backend.entity.DocumentStatus;
import com.eeip.backend.entity.Project;
import com.eeip.backend.entity.User;
import com.eeip.backend.exception.ResourceNotFoundException;
import com.eeip.backend.repository.ConversationRepository;
import com.eeip.backend.repository.DocumentRepository;
import com.eeip.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ChatService {

    private final AIService aiService;
    private final ConversationRepository conversationRepository;
    private final DocumentRepository documentRepository;
    private final ProjectService projectService;
    private final UserRepository userRepository;

    public ChatResponse askQuestion(Long projectId, ChatRequest request, String email) {

        Project project = projectService.getProjectEntity(projectId, email);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<AIQueryDocument> searchable = documentRepository
                .findByProjectAndCurrentTrueAndStatus(project, DocumentStatus.INDEXED).stream()
                .map(d -> new AIQueryDocument(d.getId().toString(), d.getVersionNumber()))
                .toList();

        AIQueryResponse aiResponse = aiService.query(projectId, request.getQuestion(), searchable);

        Conversation conversation = Conversation.builder()
                .project(project)
                .user(user)
                .question(request.getQuestion())
                .answer(aiResponse.getAnswer())
                .referencedDocument(aiResponse.getReferenced_document())
                .build();

        conversationRepository.save(conversation);

        return ChatResponse.builder()
                .answer(aiResponse.getAnswer())
                .referencedDocument(aiResponse.getReferenced_document())
                .build();
    }

    public List<ChatHistoryResponse> getHistory(Long projectId, String email) {
        Project project = projectService.getProjectEntity(projectId, email);
        return conversationRepository.findByProjectOrderByTimestampAsc(project).stream()
                .map(c -> ChatHistoryResponse.builder()
                        .question(c.getQuestion())
                        .answer(c.getAnswer())
                        .referencedDocument(c.getReferencedDocument())
                        .timestamp(c.getTimestamp())
                        .build())
                .toList();
    }
}