package com.budgetplanner.statement.service;

import com.budgetplanner.auth.repository.UserAccountRepository;
import com.budgetplanner.category.entity.Category;
import com.budgetplanner.category.entity.CategoryType;
import com.budgetplanner.category.repository.CategoryRepository;
import com.budgetplanner.common.exception.BusinessConflictException;
import com.budgetplanner.common.exception.ResourceNotFoundException;
import com.budgetplanner.statement.dto.*;
import com.budgetplanner.statement.entity.*;
import com.budgetplanner.statement.parser.PdfStatementParser;
import com.budgetplanner.statement.repository.*;
import com.budgetplanner.transaction.dto.TransactionRequest;
import com.budgetplanner.transaction.entity.TransactionSource;
import com.budgetplanner.transaction.repository.TransactionRepository;
import com.budgetplanner.transaction.service.TransactionService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Clock;
import java.time.LocalDate;
import java.math.BigDecimal;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;

@Service
@RequiredArgsConstructor
public class StatementImportService {
    private final StatementBatchRepository batches;
    private final StatementRowRepository rows;
    private final UserAccountRepository accounts;
    private final CategoryRepository categories;
    private final TransactionRepository transactionRepository;
    private final TransactionService transactions;
    private final PdfStatementParser parser;
    private final Clock clock;

    @Transactional
    public StatementPreviewResponse upload(Long ownerId, byte[] pdf) {
        if (pdf.length == 0 || pdf.length > 10 * 1024 * 1024) {
            throw new IllegalArgumentException("PDF size must be between 1 byte and 10 MB");
        }
        var parsed = parser.parse(pdf);
        accounts.findForDeletion(ownerId).orElseThrow(() -> new ResourceNotFoundException("Account not found"));
        String hash = hash(pdf);
        var existing = batches.findByOwnerIdAndFileHash(ownerId, hash);
        if (existing.isPresent()) {
            return preview(ownerId, existing.get().getId());
        }

        var batch = batches.save(new StatementBatch(ownerId, hash, clock.instant()));
        var visible = categories.findVisible(ownerId, false);
        for (var entry : parsed) {
            Long categoryId = matchCategory(visible, entry.bankCategory(), entry.type(), entry.description());
            rows.save(new StatementRow(batch, entry.rowNumber(), entry.rawText(), entry.transactionDate(),
                    entry.description(), entry.amount(), entry.type(), entry.bankCategory(), categoryId));
        }
        return preview(ownerId, batch.getId());
    }

    @Transactional(readOnly = true)
    public StatementPreviewResponse preview(Long ownerId, UUID batchId) {
        var batch = batches.findByIdAndOwnerId(batchId, ownerId).orElseThrow(StatementImportService::notFound);
        Set<OperationKey> seen = new HashSet<>();
        List<StatementRowResponse> result = new ArrayList<>();
        for (var row : rows.findByBatchIdOrderByRowNumber(batchId)) {
            List<String> errors = errors(ownerId, row);
            var key = new OperationKey(row.getTransactionDate(), row.getAmount(), row.getType(), row.getDescription());
            boolean duplicate = !seen.add(key) || duplicate(ownerId, row.getTransactionDate(), row.getAmount(),
                    row.getType(), row.getDescription());
            result.add(new StatementRowResponse(row.getId(), row.getRowNumber(), row.getRawText(),
                    row.getTransactionDate(), row.getDescription(), row.getAmount(), row.getType(),
                    row.getBankCategory(), row.getCategoryId(), TransactionSource.CARD, errors,
                    duplicate, row.getTransactionId()));
        }
        return new StatementPreviewResponse(batchId, batch.getConfirmedAt(), result);
    }

    @Transactional
    public StatementPreviewResponse confirm(Long ownerId, UUID batchId, StatementConfirmationRequest request) {
        accounts.findForDeletion(ownerId).orElseThrow(() -> new ResourceNotFoundException("Account not found"));
        var batch = batches.findForConfirmation(batchId, ownerId).orElseThrow(StatementImportService::notFound);
        if (batch.getConfirmedAt() != null) {
            return preview(ownerId, batchId);
        }

        Map<Long, StatementRow> byId = new HashMap<>();
        rows.findByBatchIdOrderByRowNumber(batchId).forEach(row -> byId.put(row.getId(), row));
        Set<Long> selected = new HashSet<>();
        for (var corrected : request.rows()) {
            var row = byId.get(corrected.rowId());
            if (row == null || !selected.add(corrected.rowId())) {
                throw new IllegalArgumentException("Each selected row must belong to this batch and occur once");
            }
            var transaction = corrected.transaction();
            if (transaction.source() != TransactionSource.CARD) {
                throw new IllegalArgumentException("Bank statement operations must use source CARD");
            }
            if (!corrected.acceptPossibleDuplicate() && duplicate(ownerId, transaction.transactionDate(),
                    transaction.amount(), transaction.type(), transaction.description())) {
                throw new BusinessConflictException("Possible duplicate requires explicit confirmation");
            }
            var saved = transactions.create(ownerId, transaction);
            row.recordTransaction(saved.id());
            row.applyCorrection(transaction);
        }
        batch.confirm(clock.instant());
        return preview(ownerId, batchId);
    }

    private List<String> errors(Long ownerId, StatementRow row) {
        List<String> errors = new ArrayList<>();
        if (row.getTransactionDate() == null) {
            errors.add("Invalid date");
        }
        if (row.getAmount() == null) {
            errors.add("Invalid amount");
        }
        if (row.getType() == null) {
            errors.add("Select income or expense");
        }
        if (row.getDescription() == null || row.getDescription().isBlank()) {
            errors.add("Review description");
        }
        if (row.getCategoryId() == null
                || categories.findVisibleById(ownerId, row.getCategoryId())
                        .filter(category -> category.getArchivedAt() == null && category.getType() == row.getType()).isEmpty()) {
            errors.add("Select an active category");
        }
        return errors;
    }

    private boolean duplicate(Long ownerId, LocalDate date, BigDecimal amount, CategoryType type, String description) {
        return date != null && amount != null && type != null
                && transactionRepository.existsByOwnerIdAndTransactionDateAndAmountAndTypeAndSourceAndDescription(
                        ownerId, date, amount, type, TransactionSource.CARD, description);
    }

    private static Long matchCategory(List<Category> visible, String bankCategory, CategoryType type, String description) {
        if (description == null
                || description.toLowerCase(Locale.ROOT).contains("перевод")
                || description.toLowerCase(Locale.ROOT).contains("transfer")) {
            return null;
        }
        String lower = description.toLowerCase(Locale.ROOT);
        String category = bankCategory;
        if (category == null && (lower.contains("пятёрочка") || lower.contains("пятерочка") || lower.contains("pyaterochka"))) {
            category = "Еда";
        }
        if (category == null) return null;

        List<String> names = switch (category.toLowerCase(Locale.ROOT)) {
            case "супермаркеты" -> List.of(category, "Еда");
            case "рестораны и кафе" -> List.of(category, "Кафе и кофе", "Еда");
            case "аптеки", "медицина" -> List.of(category, "Здоровье");
            case "прочие операции", "перевод сбп", "возврат, отмена операции" -> List.of();
            default -> List.of(category);
        };
        for (String name : names) {
            var matches = visible.stream()
                    .filter(c -> c.getType() == type && c.getName().equalsIgnoreCase(name)).toList();
            if (matches.size() > 1) return null;
            if (matches.size() == 1) return matches.getFirst().getId();
        }
        return null;
    }

    private static String hash(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 unavailable", exception);
        }
    }

    private static ResourceNotFoundException notFound() {
        return new ResourceNotFoundException("Statement batch not found");
    }

    private record OperationKey(LocalDate date, BigDecimal amount, CategoryType type, String description) {
        OperationKey {
            amount = amount == null ? null : amount.stripTrailingZeros();
        }
    }
}
