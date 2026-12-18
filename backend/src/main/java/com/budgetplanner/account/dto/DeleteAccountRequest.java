package com.budgetplanner.account.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record DeleteAccountRequest(
        @NotNull @AssertTrue Boolean confirmed,
        @NotBlank @Size(max = 72) String password
) {
    @Override
    public String toString() {
        return "DeleteAccountRequest[redacted]";
    }
}
