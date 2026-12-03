package com.budgetplanner.limit.service;

import com.budgetplanner.limit.dto.LimitWarningLevel;
import com.budgetplanner.limit.entity.MonthlyLimit;
import com.budgetplanner.limit.repository.MonthlyLimitRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class LimitWarningServiceTest {
    private static final long OWNER = 7L;
    private static final long CATEGORY = 3L;
    private static final LocalDate MONTH = LocalDate.of(2026, 12, 1);
    private MonthlyLimitRepository repository;
    private LimitWarningService service;

    @BeforeEach
    void setUp() {
        repository = mock(MonthlyLimitRepository.class);
        service = new LimitWarningService(repository);
    }

    @ParameterizedTest
    @CsvSource({"79.99, NONE", "80.00, NEAR_LIMIT", "100.00, NEAR_LIMIT", "100.01, EXCEEDED"})
    void classifiesExactMonetaryBoundaries(String spent, String expected) {
        var progress = progress("100.00", spent);
        when(repository.findProgress(OWNER, MONTH, MONTH, null)).thenReturn(List.of(progress));

        var warnings = service.forPeriod(OWNER, MONTH.plusDays(2), MONTH.plusDays(20));

        if (expected.equals("NONE")) {
            assertTrue(warnings.isEmpty());
        } else {
            assertEquals(1, warnings.size());
            assertEquals(LimitWarningLevel.valueOf(expected), warnings.getFirst().level());
            assertEquals(new BigDecimal(spent), warnings.getFirst().spentAmount());
            assertEquals(CATEGORY, warnings.getFirst().categoryId());
        }
        verify(repository).findProgress(OWNER, MONTH, MONTH, null);
    }

    @Test
    void doesNotReadProgressWithoutAnOwnedLimit() {
        when(repository.findForWarning(OWNER, CATEGORY, MONTH)).thenReturn(Optional.empty());
        assertTrue(service.afterExpense(OWNER, CATEGORY, MONTH.plusDays(4)).isEmpty());
        verify(repository).findForWarning(OWNER, CATEGORY, MONTH);
        verifyNoMoreInteractions(repository);
    }

    @Test
    void readsProgressAfterLockingTheOwnedLimit() {
        when(repository.findForWarning(OWNER, CATEGORY, MONTH)).thenReturn(Optional.of(mock(MonthlyLimit.class)));
        when(repository.findProgress(OWNER, MONTH, MONTH, CATEGORY)).thenReturn(List.of(progress("100", "100.01")));

        assertEquals(LimitWarningLevel.EXCEEDED,
                service.afterExpense(OWNER, CATEGORY, MONTH.plusDays(4)).orElseThrow().level());
        var order = inOrder(repository);
        order.verify(repository).findForWarning(OWNER, CATEGORY, MONTH);
        order.verify(repository).findProgress(OWNER, MONTH, MONTH, CATEGORY);
    }

    @Test
    void ignoresLimitsWithoutExpenses() {
        when(repository.findProgress(OWNER, MONTH, MONTH, null)).thenReturn(List.of(progress("100", null)));
        assertTrue(service.forPeriod(OWNER, MONTH, MONTH).isEmpty());
    }

    private MonthlyLimitRepository.Progress progress(String limit, String spent) {
        return new MonthlyLimitRepository.Progress() {
            public Long getCategoryId() { return CATEGORY; }
            public String getCategoryName() { return "Food"; }
            public LocalDate getMonthStart() { return MONTH; }
            public BigDecimal getLimitAmount() { return new BigDecimal(limit); }
            public BigDecimal getSpentAmount() { return spent == null ? null : new BigDecimal(spent); }
        };
    }
}
