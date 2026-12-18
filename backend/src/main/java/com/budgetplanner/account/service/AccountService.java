package com.budgetplanner.account.service;

import com.budgetplanner.account.dto.DeleteAccountRequest;
import com.budgetplanner.auth.repository.UserAccountRepository;
import com.budgetplanner.auth.util.CredentialUtils;
import com.budgetplanner.common.exception.ResourceNotFoundException;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AccountService {
    private final UserAccountRepository accounts;
    private final PasswordEncoder passwords;
    private final EntityManager entityManager;

    @Transactional
    public void delete(Long ownerId, DeleteAccountRequest request) {
        if (!Boolean.TRUE.equals(request.confirmed())) {
            throw new IllegalArgumentException("Account deletion must be confirmed");
        }
        var account = accounts.findForDeletion(ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
        if (!CredentialUtils.supportsBcrypt(request.password())
                || !passwords.matches(request.password(), account.getPasswordHash())) {
            throw new BadCredentialsException("Invalid password");
        }

        deleteOwned("PaymentConfirmation", "payment.ownerId", ownerId);
        deleteOwned("RecurringPayment", "ownerId", ownerId);
        deleteOwned("GoalContribution", "goal.ownerId", ownerId);
        deleteOwned("SavingsGoal", "ownerId", ownerId);
        deleteOwned("MonthlyLimit", "ownerId", ownerId);
        deleteOwned("StatementRow", "batch.ownerId", ownerId);
        deleteOwned("StatementBatch", "ownerId", ownerId);
        deleteOwned("Transaction", "ownerId", ownerId);
        deleteOwned("Category", "ownerId", ownerId);
        deleteOwned("UserAccessToken", "userId", ownerId);
        entityManager.remove(account);
        entityManager.flush();
    }

    private void deleteOwned(String entity, String ownerProperty, Long ownerId) {
        entityManager.createQuery("delete from " + entity + " e where e." + ownerProperty + " = :ownerId")
                .setParameter("ownerId", ownerId)
                .executeUpdate();
    }
}
