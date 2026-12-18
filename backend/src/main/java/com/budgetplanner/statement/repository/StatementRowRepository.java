package com.budgetplanner.statement.repository;

import com.budgetplanner.statement.entity.StatementRow;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface StatementRowRepository extends JpaRepository<StatementRow, Long> {
    List<StatementRow> findByBatchIdOrderByRowNumber(UUID batchId);
}
