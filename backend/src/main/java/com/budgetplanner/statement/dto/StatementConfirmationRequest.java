package com.budgetplanner.statement.dto;

import com.budgetplanner.transaction.dto.TransactionRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public record StatementConfirmationRequest(
        @NotNull @Size(min = 1, max = 2000) List<@NotNull @Valid ConfirmedRow> rows
) {
    public record ConfirmedRow(@NotNull Long rowId, @NotNull @Valid TransactionRequest transaction,
                               boolean acceptPossibleDuplicate) {}
}
