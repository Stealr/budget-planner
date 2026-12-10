package com.budgetplanner.transaction.dto;

import com.budgetplanner.category.entity.CategoryType;
import com.budgetplanner.transaction.entity.TransactionSource;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record TransactionRequest(
        @NotNull @DecimalMin("0.01") @DecimalMax("999999999.99") @Digits(integer = 9, fraction = 2) BigDecimal amount,
        @NotNull CategoryType type,
        @NotNull Long categoryId,
        @Size(max = 500) String description,
        @NotNull LocalDate transactionDate,
        TransactionSource source
) {
    public TransactionRequest {
        source = source == null ? TransactionSource.CARD : source;
    }

    public TransactionRequest(BigDecimal amount, CategoryType type, Long categoryId,
                              String description, LocalDate transactionDate) {
        this(amount, type, categoryId, description, transactionDate, TransactionSource.CARD);
    }
}
