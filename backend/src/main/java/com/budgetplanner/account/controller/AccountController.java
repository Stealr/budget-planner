package com.budgetplanner.account.controller;

import com.budgetplanner.account.dto.DeleteAccountRequest;
import com.budgetplanner.account.service.AccountService;
import com.budgetplanner.auth.security.CurrentUserId;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/account")
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class AccountController {
    private final AccountService accounts;

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@Parameter(hidden = true) @CurrentUserId Long ownerId,
                       @Valid @RequestBody DeleteAccountRequest request) {
        accounts.delete(ownerId, request);
    }
}
