package com.budgetplanner.transaction.repository;

import com.budgetplanner.category.entity.CategoryType;
import com.budgetplanner.transaction.entity.Transaction;
import com.budgetplanner.transaction.entity.TransactionSource;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    String FILTER = """
            where t.ownerId = :ownerId
              and (:type is null or t.type = :type)
              and (:categoryId is null or t.category.id = :categoryId)
              and (cast(:dateFrom as LocalDate) is null or t.transactionDate >= :dateFrom)
              and (cast(:dateTo as LocalDate) is null or t.transactionDate <= :dateTo)
              and (:source is null or t.source = :source)
            """;

    boolean existsByCategoryId(Long categoryId);

    Optional<Transaction> findByIdAndOwnerId(Long id, Long ownerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Transaction t where t.id = :id and t.ownerId = :ownerId")
    Optional<Transaction> findForUpdate(@Param("id") Long id, @Param("ownerId") Long ownerId);

    @Query("select t from Transaction t join fetch t.category " + FILTER)
    Page<Transaction> findFiltered(@Param("ownerId") Long ownerId,
                                   @Param("type") CategoryType type,
                                   @Param("categoryId") Long categoryId,
                                   @Param("dateFrom") LocalDate dateFrom,
                                   @Param("dateTo") LocalDate dateTo,
                                   @Param("source") TransactionSource source,
                                   Pageable pageable);

    @Query("""
            select coalesce(sum(case when t.type = com.budgetplanner.category.entity.CategoryType.INCOME
                        then t.amount else 0BD end), 0BD) as income,
                   coalesce(sum(case when t.type = com.budgetplanner.category.entity.CategoryType.EXPENSE
                        then t.amount else 0BD end), 0BD) as expenses
            from Transaction t
            """ + FILTER)
    Totals summarize(@Param("ownerId") Long ownerId,
                     @Param("type") CategoryType type,
                     @Param("categoryId") Long categoryId,
                     @Param("dateFrom") LocalDate dateFrom,
                     @Param("dateTo") LocalDate dateTo,
                     @Param("source") TransactionSource source);

    boolean existsByOwnerIdAndTransactionDateAndAmountAndTypeAndSourceAndDescription(
            Long ownerId, LocalDate transactionDate, BigDecimal amount, CategoryType type,
            TransactionSource source, String description);

    interface Totals {
        BigDecimal getIncome();
        BigDecimal getExpenses();
    }
}
