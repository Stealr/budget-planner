package com.budgetplanner.recurring.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PaymentOccurrenceResponse(Long paymentId, String name, BigDecimal amount, LocalDate dueDate,
                                        boolean confirmed) {}
