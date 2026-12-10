package com.budgetplanner.statement.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import java.time.Instant;
import java.util.UUID;

@Entity
@Getter
@Table(name = "statement_batches")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StatementBatch {
    @Id
    private UUID id;
    @Column(name = "owner_id", nullable = false, updatable = false)
    private Long ownerId;
    @Column(name = "file_hash", nullable = false, length = 64, updatable = false)
    private String fileHash;
    @Column(name = "confirmed_at")
    private Instant confirmedAt;
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public StatementBatch(Long ownerId, String fileHash, Instant createdAt) {
        this.id = UUID.randomUUID();
        this.ownerId = ownerId;
        this.fileHash = fileHash;
        this.createdAt = createdAt;
    }

    public void confirm(Instant now) {
        this.confirmedAt = now;
    }
}
