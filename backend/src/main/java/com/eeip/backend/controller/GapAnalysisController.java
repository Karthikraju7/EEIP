package com.eeip.backend.controller;

import com.eeip.backend.dto.request.GapAnalysisRequest;
import com.eeip.backend.dto.response.GapAnalysisResponse;
import com.eeip.backend.security.UserPrincipal;
import com.eeip.backend.service.GapAnalysisService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/projects/{projectId}/gap-analysis")
@RequiredArgsConstructor
public class GapAnalysisController {

    private final GapAnalysisService gapAnalysisService;

    @PostMapping
    public ResponseEntity<GapAnalysisResponse> analyze(@PathVariable Long projectId,
                                                       @Valid @RequestBody GapAnalysisRequest request,
                                                       @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(
                gapAnalysisService.analyze(projectId, request.getRequirementsDocumentId(), principal.getUsername()));
    }
}