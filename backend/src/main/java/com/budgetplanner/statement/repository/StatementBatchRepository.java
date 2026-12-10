package com.budgetplanner.statement.repository;

import com.budgetplanner.statement.entity.StatementBatch;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import java.util.UUID;

public interface StatementBatchRepository extends JpaRepository<StatementBatch, UUID> {
    Optional<StatementBatch> findByOwnerIdAndFileHash(Long ownerId, String fileHash);
    Optional<StatementBatch> findByIdAndOwnerId(UUID id, Long ownerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from StatementBatch b where b.id = :id and b.ownerId = :ownerId")
    Optional<StatementBatch> findForConfirmation(@Param("id") UUID id, @Param("ownerId") Long ownerId);
}
