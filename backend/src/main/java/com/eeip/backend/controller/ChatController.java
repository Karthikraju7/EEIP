package com.eeip.backend.controller;

import com.eeip.backend.dto.request.ChatRequest;
import com.eeip.backend.dto.response.ChatHistoryResponse;
import com.eeip.backend.dto.response.ChatResponse;
import com.eeip.backend.security.UserPrincipal;
import com.eeip.backend.service.ChatService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/projects/{projectId}/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @PostMapping
    public ResponseEntity<ChatResponse> ask(@PathVariable Long projectId,
                                            @Valid @RequestBody ChatRequest request,
                                            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(chatService.askQuestion(projectId, request, principal.getUsername()));
    }

    @GetMapping("/history")
    public ResponseEntity<List<ChatHistoryResponse>> history(@PathVariable Long projectId,
                                                             @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(chatService.getHistory(projectId, principal.getUsername()));
    }
}