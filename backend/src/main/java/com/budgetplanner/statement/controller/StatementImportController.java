package com.budgetplanner.statement.controller;

import com.budgetplanner.auth.security.CurrentUserId;
import com.budgetplanner.statement.dto.*;
import com.budgetplanner.statement.service.StatementImportService;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/statements")
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class StatementImportController {
    private final StatementImportService statements;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public StatementPreviewResponse upload(@Parameter(hidden = true) @CurrentUserId Long ownerId,
                                            @RequestPart("file") MultipartFile file) throws IOException {
        return statements.upload(ownerId, file.getBytes());
    }

    @GetMapping("/{batchId}")
    public StatementPreviewResponse preview(@Parameter(hidden = true) @CurrentUserId Long ownerId,
                                             @PathVariable UUID batchId) {
        return statements.preview(ownerId, batchId);
    }

    @PostMapping("/{batchId}/confirm")
    public StatementPreviewResponse confirm(@Parameter(hidden = true) @CurrentUserId Long ownerId,
                                             @PathVariable UUID batchId,
                                             @Valid @RequestBody StatementConfirmationRequest request) {
        return statements.confirm(ownerId, batchId, request);
    }
}
