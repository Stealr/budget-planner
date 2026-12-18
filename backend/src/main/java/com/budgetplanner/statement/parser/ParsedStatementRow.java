package com.budgetplanner.statement.parser;

import com.budgetplanner.category.entity.CategoryType;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ParsedStatementRow(int rowNumber, String rawText, LocalDate transactionDate, String description,
                                 BigDecimal amount, CategoryType type, String bankCategory) {}
