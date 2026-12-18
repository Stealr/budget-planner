package com.budgetplanner.statement.dto;

import com.budgetplanner.category.entity.CategoryType;
import com.budgetplanner.transaction.entity.TransactionSource;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record StatementRowResponse(Long id, int rowNumber, String rawText, LocalDate transactionDate,
                                   String description, BigDecimal amount, CategoryType type, String bankCategory,
                                   Long categoryId, TransactionSource source, List<String> errors,
                                   boolean possibleDuplicate, Long transactionId) {}
