package com.budgetplanner.statement.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record StatementPreviewResponse(UUID batchId, Instant confirmedAt, List<StatementRowResponse> rows) {}
