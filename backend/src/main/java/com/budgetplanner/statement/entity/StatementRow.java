package com.budgetplanner.statement.entity;

import com.budgetplanner.category.entity.CategoryType;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Getter
@Table(name = "statement_rows")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StatementRow {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "batch_id", nullable = false, updatable = false)
    private StatementBatch batch;
    @Column(name = "row_number", nullable = false, updatable = false)
    private int rowNumber;
    @Column(name = "raw_text", nullable = false, columnDefinition = "text")
    private String rawText;
    @Column(name = "transaction_date")
    private LocalDate transactionDate;
    @Column(length = 500)
    private String description;
    @Column(precision = 19, scale = 2)
    private BigDecimal amount;
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private CategoryType type;
    @Column(name = "bank_category", length = 100)
    private String bankCategory;
    @Column(name = "category_id")
    private Long categoryId;
    @Column(name = "transaction_id")
    private Long transactionId;

    public StatementRow(StatementBatch batch, int rowNumber, String rawText, LocalDate transactionDate,
                        String description, BigDecimal amount, CategoryType type, String bankCategory, Long categoryId) {
        this.batch = batch;
        this.rowNumber = rowNumber;
        this.rawText = rawText;
        this.transactionDate = transactionDate;
        this.description = description;
        this.amount = amount;
        this.type = type;
        this.bankCategory = bankCategory;
        this.categoryId = categoryId;
    }

    public void applyCorrection(com.budgetplanner.transaction.dto.TransactionRequest request) {
        this.transactionDate = request.transactionDate();
        this.description = request.description();
        this.amount = request.amount();
        this.type = request.type();
        this.categoryId = request.categoryId();
    }

    public void recordTransaction(Long transactionId) {
        this.transactionId = transactionId;
    }
}
