package com.budgetplanner;

import com.budgetplanner.auth.dto.*;
import com.budgetplanner.auth.service.AuthService;
import com.budgetplanner.category.dto.*;
import com.budgetplanner.category.entity.CategoryType;
import com.budgetplanner.category.service.CategoryService;
import com.budgetplanner.common.exception.*;
import com.budgetplanner.dashboard.dto.DashboardGroupBy;
import com.budgetplanner.dashboard.service.DashboardService;
import com.budgetplanner.goal.dto.*;
import com.budgetplanner.goal.service.SavingsGoalService;
import com.budgetplanner.limit.service.MonthlyLimitService;
import com.budgetplanner.recurring.dto.*;
import com.budgetplanner.recurring.service.RecurringPaymentService;
import com.budgetplanner.transaction.dto.*;
import com.budgetplanner.transaction.service.TransactionService;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.data.domain.PageRequest;
import org.springframework.context.annotation.*;
import org.springframework.boot.test.context.TestConfiguration;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;

import java.math.BigDecimal;
import java.time.*;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Import(BusinessIntegrationTest.FixedTime.class)
class BusinessIntegrationTest {
    static final EmbeddedPostgres POSTGRES = startDatabase();
    static final LocalDate TODAY = LocalDate.of(2026,11,27);
    static final YearMonth MONTH = YearMonth.from(TODAY);

    static EmbeddedPostgres startDatabase() {
        try { return EmbeddedPostgres.builder()
                .setErrorRedirector(ProcessBuilder.Redirect.INHERIT)
                .setOutputRedirector(ProcessBuilder.Redirect.INHERIT)
                .start(); }
        catch (java.io.IOException error) { throw new ExceptionInInitializerError(error); }
    }

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry properties) {
        properties.add("spring.datasource.url", () -> POSTGRES.getJdbcUrl("postgres","postgres"));
        properties.add("spring.datasource.username", () -> "postgres");
        properties.add("spring.datasource.password", () -> "postgres");
        properties.add("spring.datasource.hikari.maximum-pool-size", () -> "4");
    }

    @TestConfiguration
    static class FixedTime {
        @Bean @Primary Clock testClock() {
            return Clock.fixed(TODAY.atTime(12,0).toInstant(ZoneOffset.UTC), ZoneOffset.UTC);
        }
    }

    @Autowired AuthService auth;
    @Autowired CategoryService categories;
    @Autowired TransactionService transactions;
    @Autowired MonthlyLimitService limits;
    @Autowired DashboardService dashboard;
    @Autowired SavingsGoalService goals;
    @Autowired RecurringPaymentService recurring;
    @Autowired MockMvc mvc;
    long owner;
    long other;

    @BeforeEach void accounts() {
        owner = register();
        other = register();
    }

    long register() {
        return auth.register(new RegisterRequest(UUID.randomUUID()+"@example.com","password123")).id();
    }

    BigDecimal money(String value) { return new BigDecimal(value); }

    TransactionRequest expense(Long categoryId, String amount, LocalDate date) {
        return new TransactionRequest(money(amount), CategoryType.EXPENSE, categoryId,"test",date);
    }

    @Test void categoriesAndTransactionsPreserveHistoryAndOwnership() {
        assertThat(categories.list(owner,false)).filteredOn(CategoryResponse::standard).hasSize(10);
        var cat = categories.create(owner,new CategoryRequest(" Food ",CategoryType.EXPENSE));
        assertThat(cat.name()).isEqualTo("Food");
        assertThatThrownBy(() -> categories.get(other,cat.id())).isInstanceOf(ResourceNotFoundException.class);
        var tx = transactions.create(owner,expense(cat.id(),"12.34",TODAY));
        assertThat(transactions.get(owner,tx.id()).amount()).isEqualByComparingTo("12.34");
        assertThatThrownBy(() -> transactions.get(other,tx.id())).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> transactions.update(other,tx.id(),expense(cat.id(),"1",TODAY))).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> transactions.delete(other,tx.id())).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> categories.delete(owner,cat.id())).isInstanceOf(BusinessConflictException.class);
        assertThatThrownBy(() -> categories.update(owner,cat.id(),new CategoryRequest("Food",CategoryType.INCOME))).isInstanceOf(BusinessConflictException.class);
        categories.archive(owner,cat.id());
        categories.archive(owner,cat.id());
        assertThat(categories.list(owner,false)).noneMatch(c -> c.id().equals(cat.id()));
        assertThat(categories.list(owner,true)).anyMatch(c -> c.id().equals(cat.id()));
        assertThatThrownBy(() -> transactions.create(owner,expense(cat.id(),"1",TODAY))).isInstanceOf(BusinessConflictException.class);
        transactions.update(owner,tx.id(),expense(cat.id(),"20",TODAY));
        assertThat(transactions.list(owner,null,null,TODAY,TODAY,PageRequest.of(0,20)).getTotalElements()).isEqualTo(1);
        transactions.delete(owner,tx.id());
        categories.delete(owner,cat.id());
        assertThatThrownBy(() -> categories.get(owner,cat.id())).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test void limitsWarningsAndDashboardUseExactCalendarTotals() {
        var cat = categories.create(owner,new CategoryRequest("Expenses",CategoryType.EXPENSE));
        var income = categories.list(owner,false).stream().filter(c -> c.type()==CategoryType.INCOME).findFirst().orElseThrow();
        limits.set(owner,cat.id(),MONTH,money("100"));
        assertThat(limits.get(owner,cat.id(),MONTH).spentAmount()).isEqualByComparingTo("0");
        transactions.create(owner,new TransactionRequest(money("200"),CategoryType.INCOME,income.id(),null,TODAY.minusMonths(1)));
        transactions.create(owner,expense(cat.id(),"20",TODAY.withDayOfMonth(1).minusDays(1)));
        assertThat(transactions.create(owner,expense(cat.id(),"79.99",TODAY)).limitWarning()).isNull();
        assertThat(transactions.create(owner,expense(cat.id(),"0.01",TODAY)).limitWarning().level().name()).isEqualTo("NEAR_LIMIT");
        var last = transactions.create(owner,expense(cat.id(),"20.01",TODAY));
        assertThat(last.limitWarning().level().name()).isEqualTo("EXCEEDED");
        var report = dashboard.get(owner,TODAY.withDayOfMonth(1),TODAY,DashboardGroupBy.WEEK);
        assertThat(report.openingBalance()).isEqualByComparingTo("180");
        assertThat(report.balance()).isEqualByComparingTo("79.99");
        assertThat(report.expenses()).isEqualByComparingTo("100.01");
        assertThat(report.expensesByCategory()).hasSize(1);
        assertThat(report.limitWarnings()).hasSize(1);
        assertThat(dashboard.get(other,TODAY,TODAY,DashboardGroupBy.DAY).expenses()).isEqualByComparingTo("0");
        assertThat(limits.list(other,MONTH)).isEmpty();
        assertThatThrownBy(() -> limits.get(other,cat.id(),MONTH)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> limits.set(other,cat.id(),MONTH,money("10"))).isInstanceOf(ResourceNotFoundException.class);
        limits.set(owner,cat.id(),MONTH,money("200"));
        assertThat(limits.list(owner,MONTH)).hasSize(1);
        limits.delete(owner,cat.id(),MONTH);
        limits.delete(owner,cat.id(),MONTH);
        assertThat(limits.list(owner,MONTH)).isEmpty();
    }

    @Test void goalContributionsAreIdempotentAndSeparateFromExpenses() {
        var goal = goals.create(owner,new SavingsGoalRequest(" Laptop ",money("100"),TODAY.plusMonths(2)));
        var key = UUID.randomUUID();
        assertThat(goals.contribute(owner,goal.id(),key,money("60")).completed()).isFalse();
        assertThat(goals.contribute(owner,goal.id(),key,money("60")).savedAmount()).isEqualByComparingTo("60");
        assertThatThrownBy(() -> goals.contribute(owner,goal.id(),key,money("61"))).isInstanceOf(BusinessConflictException.class);
        assertThat(goals.contribute(owner,goal.id(),UUID.randomUUID(),money("40")).completed()).isTrue();
        assertThat(goals.list(owner)).hasSize(1);
        assertThat(goals.list(other)).isEmpty();
        assertThatThrownBy(() -> goals.get(other,goal.id())).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> goals.contribute(other,goal.id(),UUID.randomUUID(),money("1"))).isInstanceOf(ResourceNotFoundException.class);
        var report = dashboard.get(owner,TODAY,TODAY,DashboardGroupBy.DAY);
        assertThat(report.expenses()).isEqualByComparingTo("0");
        assertThat(report.reservedForGoals()).isEqualByComparingTo("100");
        assertThat(report.availableBalance()).isEqualByComparingTo("-100");
        assertThat(goals.reservedThrough(owner,TODAY.minusDays(1))).isEqualByComparingTo("0");
    }

    @Test void recurringPaymentsRequireConfirmationAndNeverDuplicateExpenses() {
        var cat = categories.create(owner,new CategoryRequest("Rent",CategoryType.EXPENSE));
        var request = new RecurringPaymentRequest(" Rent ",money("80"),cat.id(),30,true);
        var payment = recurring.create(owner,request);
        assertThat(recurring.list(owner)).hasSize(1);
        assertThat(recurring.list(other)).isEmpty();
        assertThat(recurring.reminders(owner)).hasSize(1);
        assertThat(recurring.reminders(owner)).hasSize(1);
        assertThatThrownBy(() -> categories.delete(owner,cat.id())).isInstanceOf(BusinessConflictException.class);
        assertThatThrownBy(() -> categories.update(owner,cat.id(),new CategoryRequest("Rent",CategoryType.INCOME))).isInstanceOf(BusinessConflictException.class);
        recurring.update(owner,payment.id(),new RecurringPaymentRequest("Rent",money("80"),cat.id(),30,false));
        assertThat(recurring.reminders(owner)).isEmpty();
        recurring.update(owner,payment.id(),request);
        assertThatThrownBy(() -> recurring.confirm(other,payment.id(),TODAY.withDayOfMonth(30))).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> recurring.confirm(owner,payment.id(),TODAY.plusMonths(1))).isInstanceOf(BusinessConflictException.class);
        var result = recurring.confirm(owner,payment.id(),TODAY.withDayOfMonth(30));
        assertThat(recurring.confirm(owner,payment.id(),TODAY.withDayOfMonth(30)).transactionId()).isEqualTo(result.transactionId());
        assertThat(recurring.reminders(owner)).isEmpty();
        assertThat(transactions.list(owner,null,null,null,null,PageRequest.of(0,20)).getTotalElements()).isEqualTo(1);
        transactions.delete(owner,result.transactionId());
        assertThat(recurring.confirm(owner,payment.id(),TODAY.withDayOfMonth(30)).transactionId()).isNull();
        recurring.delete(owner,payment.id());
        categories.delete(owner,cat.id());
    }

    @Test void paymentCalendarClampsDatesAndPreservesConfirmedOccurrences() {
        var rent = categories.create(owner, new CategoryRequest("Rent", CategoryType.EXPENSE));
        var payment = recurring.create(owner, new RecurringPaymentRequest("Rent", money("1500"),
                rent.id(), 31, false));
        var dueDate = MONTH.atEndOfMonth();
        assertThat(recurring.calendar(owner, MONTH)).singleElement().satisfies(occurrence -> {
            assertThat(occurrence.dueDate()).isEqualTo(dueDate);
            assertThat(occurrence.confirmed()).isFalse();
        });
        assertThat(recurring.calendar(other, MONTH)).isEmpty();

        recurring.confirm(owner, payment.id(), dueDate);
        recurring.update(owner, payment.id(), new RecurringPaymentRequest("Rent", money("1500"),
                rent.id(), 28, false));
        assertThat(recurring.calendar(owner, MONTH))
                .singleElement().satisfies(occurrence -> {
                    assertThat(occurrence.dueDate()).isEqualTo(dueDate);
                    assertThat(occurrence.confirmed()).isTrue();
                });
        assertThat(recurring.calendar(owner, MONTH.plusMonths(1)))
                .singleElement().satisfies(occurrence -> {
                    assertThat(occurrence.dueDate()).isEqualTo(MONTH.plusMonths(1).atDay(28));
                    assertThat(occurrence.confirmed()).isFalse();
                });
    }


    @Test
    void simultaneousRetriesCreditOneContributionAndCreateOneExpense() throws Exception {
        var goal = goals.create(owner, new SavingsGoalRequest("Laptop", money("100"), TODAY.plusMonths(1)));
        var contributionId = UUID.randomUUID();
        var category = categories.create(owner, new CategoryRequest("Subscription", CategoryType.EXPENSE));
        var payment = recurring.create(owner,
                new RecurringPaymentRequest("Subscription", money("10"), category.id(), TODAY.getDayOfMonth(), true));

        try (var executor = java.util.concurrent.Executors.newFixedThreadPool(2)) {
            var ready = new java.util.concurrent.CountDownLatch(2);
            var start = new java.util.concurrent.CountDownLatch(1);
            java.util.concurrent.Callable<SavingsGoalResponse> contribute = () -> {
                ready.countDown();
                if (!start.await(10, java.util.concurrent.TimeUnit.SECONDS)) {
                    throw new IllegalStateException("Contribution start barrier timed out");
                }
                return goals.contribute(owner, goal.id(), contributionId, money("30"));
            };
            var first = executor.submit(contribute);
            var second = executor.submit(contribute);
            assertThat(ready.await(10, java.util.concurrent.TimeUnit.SECONDS)).isTrue();
            start.countDown();
            assertThat(first.get(15, java.util.concurrent.TimeUnit.SECONDS).savedAmount()).isEqualByComparingTo("30");
            assertThat(second.get(15, java.util.concurrent.TimeUnit.SECONDS).savedAmount()).isEqualByComparingTo("30");

            var paymentReady = new java.util.concurrent.CountDownLatch(2);
            var paymentStart = new java.util.concurrent.CountDownLatch(1);
            java.util.concurrent.Callable<PaymentConfirmationResponse> confirm = () -> {
                paymentReady.countDown();
                if (!paymentStart.await(10, java.util.concurrent.TimeUnit.SECONDS)) {
                    throw new IllegalStateException("Payment start barrier timed out");
                }
                return recurring.confirm(owner, payment.id(), TODAY);
            };
            var firstPayment = executor.submit(confirm);
            var secondPayment = executor.submit(confirm);
            assertThat(paymentReady.await(10, java.util.concurrent.TimeUnit.SECONDS)).isTrue();
            paymentStart.countDown();
            assertThat(firstPayment.get(15, java.util.concurrent.TimeUnit.SECONDS).transactionId())
                    .isEqualTo(secondPayment.get(15, java.util.concurrent.TimeUnit.SECONDS).transactionId());
        }

        assertThat(goals.get(owner, goal.id()).savedAmount()).isEqualByComparingTo("30");
        assertThat(transactions.list(owner, null, null, null, null, PageRequest.of(0, 20)).getTotalElements())
                .isEqualTo(1);
    }
    @Test void httpSecurityValidationAndLoginWorkTogether() throws Exception {
        mvc.perform(get("/api/v1/goals")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/auth/register").contentType("application/json").content("{\"email\":\"bad\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest());
        String email = UUID.randomUUID()+"@example.com";
        String body = "{\"email\":\""+email+"\",\"password\":\"password123\"}";
        mvc.perform(post("/api/v1/auth/register").contentType("application/json").content(body)).andExpect(status().isCreated());
        mvc.perform(post("/api/v1/auth/register").contentType("application/json").content(body)).andExpect(status().isConflict());
        var login = auth.login(new LoginRequest(email,"password123"));
        mvc.perform(get("/api/v1/goals").header("Authorization","Bearer "+login.accessToken())).andExpect(status().isOk());
        mvc.perform(post("/api/v1/auth/login").contentType("application/json").content("{\"email\":\""+email+"\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Autowired com.budgetplanner.statement.service.StatementImportService statements;
    @Autowired com.budgetplanner.account.service.AccountService accountService;
    @Autowired com.budgetplanner.auth.repository.UserAccountRepository accountRepository;
    @Autowired org.springframework.jdbc.core.JdbcTemplate jdbc;

    private byte[] statementPdf(String... lines) throws java.io.IOException {
        try (var pdf = new org.apache.pdfbox.pdmodel.PDDocument();
             var bytes = new java.io.ByteArrayOutputStream()) {
            var page = new org.apache.pdfbox.pdmodel.PDPage();
            pdf.addPage(page);
            try (var content = new org.apache.pdfbox.pdmodel.PDPageContentStream(pdf, page)) {
                content.beginText();
                content.setFont(new org.apache.pdfbox.pdmodel.font.PDType1Font(
                        org.apache.pdfbox.pdmodel.font.Standard14Fonts.FontName.HELVETICA), 10);
                content.setLeading(15);
                content.newLineAtOffset(30, 750);
                for (String line : lines) {
                    content.showText(line);
                    content.newLine();
                }
                content.endText();
            }
            pdf.save(bytes);
            return bytes.toByteArray();
        }
    }

    private com.budgetplanner.statement.dto.StatementConfirmationRequest confirmRows(
            com.budgetplanner.statement.dto.StatementConfirmationRequest.ConfirmedRow... selected) {
        return new com.budgetplanner.statement.dto.StatementConfirmationRequest(java.util.List.of(selected));
    }

    @Test
    void sourceFiltersAndTotalsApplyToWholeSelection() {
        var category = categories.create(owner, new CategoryRequest("Sources", CategoryType.EXPENSE));
        var income = categories.list(owner, false).stream().filter(c -> c.type() == CategoryType.INCOME)
                .findFirst().orElseThrow();
        var cash = com.budgetplanner.transaction.entity.TransactionSource.CASH;
        var card = com.budgetplanner.transaction.entity.TransactionSource.CARD;
        transactions.create(owner, new TransactionRequest(money("10.01"), CategoryType.EXPENSE,
                category.id(), "cash", TODAY, cash));
        var second = transactions.create(owner, new TransactionRequest(money("2.34"), CategoryType.EXPENSE,
                category.id(), "cash2", TODAY, cash));
        transactions.create(owner, expense(category.id(), "50", TODAY));
        transactions.create(owner, new TransactionRequest(money("100"), CategoryType.INCOME,
                income.id(), null, TODAY, cash));
        transactions.create(other, new TransactionRequest(money("1000"), CategoryType.EXPENSE,
                categories.list(other, false).stream().filter(c -> c.standard() && c.type() == CategoryType.EXPENSE)
                        .findFirst().orElseThrow().id(), null, TODAY, cash));
        var page = transactions.list(owner, CategoryType.EXPENSE, category.id(), TODAY, TODAY, cash, PageRequest.of(0, 1));
        assertThat(page.getContent()).hasSize(1);
        assertThat(page.getTotalElements()).isEqualTo(2);
        var summary = transactions.summary(owner, CategoryType.EXPENSE, category.id(), TODAY, TODAY, cash);
        assertThat(summary.expenses()).isEqualByComparingTo("12.35");
        assertThat(summary.difference()).isEqualByComparingTo("-12.35");
        assertThat(transactions.summary(owner, null, null, TODAY, TODAY, cash).income()).isEqualByComparingTo("100");
        transactions.update(owner, second.id(), new TransactionRequest(money("3.34"), CategoryType.EXPENSE,
                category.id(), "changed", TODAY, card));
        assertThat(transactions.get(owner, second.id()).source()).isEqualTo(card);
        assertThat(transactions.summary(owner, null, category.id(), TODAY, TODAY, cash).expenses())
                .isEqualByComparingTo("10.01");
        transactions.delete(owner, second.id());
        assertThat(transactions.summary(owner, null, category.id(), TODAY, TODAY, card).expenses())
                .isEqualByComparingTo("50");
        assertThat(transactions.summary(owner, null, null, TODAY.plusYears(1), null, null).expenses())
                .isEqualByComparingTo("0");
        assertThatThrownBy(() -> transactions.summary(owner, null, null, TODAY, TODAY.minusDays(1), null))
                .isInstanceOf(IllegalArgumentException.class);
        var request = new RecurringPaymentRequest("Cash rent", money("7"), category.id(), TODAY.getDayOfMonth(), true, cash);
        var payment = recurring.create(owner, request);
        assertThat(payment.source()).isEqualTo(cash);
        var confirmation = recurring.confirm(owner, payment.id(), TODAY);
        assertThat(transactions.get(owner, confirmation.transactionId()).source()).isEqualTo(cash);
    }

    @Test
    void importRequiresReviewIsAtomicAndCanOnlyBeConfirmedOnce() throws Exception {
        var category = categories.create(owner, new CategoryRequest("Food", CategoryType.EXPENSE));
        byte[] file = statementPdf("DATE;DESCRIPTION;AMOUNT;TYPE;CATEGORY",
                "27.11.2026;Store;80.00;EXPENSE;Food",
                "invalid;Transfer;bad;UNKNOWN;Other");
        var preview = statements.upload(owner, file);
        assertThat(preview.rows()).hasSize(2);
        assertThat(preview.rows().getFirst().categoryId()).isEqualTo(category.id());
        assertThat(preview.rows().getFirst().errors()).isEmpty();
        assertThat(preview.rows().get(1).errors()).isNotEmpty();
        assertThat(statements.upload(owner, file).batchId()).isEqualTo(preview.batchId());
        assertThat(statements.upload(other, file).batchId()).isNotEqualTo(preview.batchId());
        assertThatThrownBy(() -> statements.preview(other, preview.batchId())).isInstanceOf(ResourceNotFoundException.class);
        var first = new com.budgetplanner.statement.dto.StatementConfirmationRequest.ConfirmedRow(
                preview.rows().getFirst().id(), expense(category.id(), "80", TODAY), false);
        var invalid = new com.budgetplanner.statement.dto.StatementConfirmationRequest.ConfirmedRow(
                preview.rows().get(1).id(), expense(-1L, "20", TODAY), false);
        assertThatThrownBy(() -> statements.confirm(owner, preview.batchId(), confirmRows(first, invalid)))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThat(transactions.list(owner, null, null, null, null, PageRequest.of(0, 20))).isEmpty();
        assertThat(statements.preview(owner, preview.batchId()).confirmedAt()).isNull();
        limits.set(owner, category.id(), MONTH, money("100"));
        var fixed = new com.budgetplanner.statement.dto.StatementConfirmationRequest.ConfirmedRow(
                preview.rows().get(1).id(), expense(category.id(), "20", TODAY), false);
        var confirmed = statements.confirm(owner, preview.batchId(), confirmRows(first, fixed));
        assertThat(confirmed.confirmedAt()).isNotNull();
        assertThat(confirmed.rows()).allMatch(row -> row.transactionId() != null && row.errors().isEmpty());
        statements.confirm(owner, preview.batchId(), confirmRows(first, fixed));
        assertThat(transactions.list(owner, null, null, null, null, PageRequest.of(0, 20)).getTotalElements()).isEqualTo(2);
        assertThat(limits.get(owner, category.id(), MONTH).spentAmount()).isEqualByComparingTo("100");
        assertThat(dashboard.get(owner, TODAY, TODAY, DashboardGroupBy.DAY).limitWarnings()).hasSize(1);
        assertThatThrownBy(() -> statements.confirm(other, preview.batchId(), confirmRows(first)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void importFlagsDuplicatesAndRequiresExplicitApproval() throws Exception {
        var category = categories.create(owner, new CategoryRequest("Food", CategoryType.EXPENSE));
        var input = new TransactionRequest(money("12"), CategoryType.EXPENSE, category.id(), "Store", TODAY);
        transactions.create(owner, input);
        var preview = statements.upload(owner, statementPdf("DATE;DESCRIPTION;AMOUNT;TYPE;CATEGORY",
                "27.11.2026;Store;12.00;EXPENSE;Food", "27.11.2026;Store;12;EXPENSE;Food"));
        assertThat(preview.rows()).allMatch(com.budgetplanner.statement.dto.StatementRowResponse::possibleDuplicate);
        var rowId = preview.rows().getFirst().id();
        assertThatThrownBy(() -> statements.confirm(owner, preview.batchId(), confirmRows(
                new com.budgetplanner.statement.dto.StatementConfirmationRequest.ConfirmedRow(rowId, input, false))))
                .isInstanceOf(BusinessConflictException.class);
        statements.confirm(owner, preview.batchId(), confirmRows(
                new com.budgetplanner.statement.dto.StatementConfirmationRequest.ConfirmedRow(rowId, input, true)));
        assertThat(transactions.summary(owner, null, category.id(), TODAY, TODAY, null).expenses()).isEqualByComparingTo("24");
    }

    @Test
    void deletingAccountRemovesAllOwnedDataAndRevokesEveryToken() throws Exception {
        var user = accountRepository.findById(owner).orElseThrow();
        var token = auth.login(new LoginRequest(user.getEmail(), "password123")).accessToken();
        var secondToken = auth.login(new LoginRequest(user.getEmail(), "password123")).accessToken();
        var category = categories.create(owner, new CategoryRequest("Owned", CategoryType.EXPENSE));
        var otherCategory = categories.create(other, new CategoryRequest("Other", CategoryType.EXPENSE));
        var otherTransaction = transactions.create(other, expense(otherCategory.id(), "4", TODAY));
        var goal = goals.create(owner, new SavingsGoalRequest("Delete me", money("100"), TODAY.plusMonths(1)));
        goals.contribute(owner, goal.id(), UUID.randomUUID(), money("10"));
        var payment = recurring.create(owner, new RecurringPaymentRequest("Rent", money("5"), category.id(), TODAY.getDayOfMonth(), true));
        recurring.confirm(owner, payment.id(), TODAY);
        limits.set(owner, category.id(), MONTH, money("100"));
        var batch = statements.upload(owner, statementPdf("DATE;DESCRIPTION;AMOUNT;TYPE;CATEGORY",
                "27.11.2026;Imported;6.00;EXPENSE;Owned"));
        statements.confirm(owner, batch.batchId(), confirmRows(
                new com.budgetplanner.statement.dto.StatementConfirmationRequest.ConfirmedRow(
                        batch.rows().getFirst().id(), expense(category.id(), "6", TODAY), false)));

        assertThatThrownBy(() -> accountService.delete(owner,
                new com.budgetplanner.account.dto.DeleteAccountRequest(false, "password123")))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> accountService.delete(owner,
                new com.budgetplanner.account.dto.DeleteAccountRequest(true, "wrong")))
                .isInstanceOf(org.springframework.security.authentication.BadCredentialsException.class);
        assertThat(statements.preview(owner, batch.batchId()).rows()).hasSize(1);

        mvc.perform(delete("/api/v1/account").header("Authorization", "Bearer " + token)
                .contentType("application/json").content("{\"confirmed\":true,\"password\":\"password123\"}"))
                .andExpect(status().isNoContent());
        assertThat(accountRepository.existsById(owner)).isFalse();
        for (String table : java.util.List.of("categories", "transactions", "monthly_limits",
                "savings_goals", "recurring_payments", "statement_batches")) {
            assertThat(jdbc.queryForObject("select count(*) from " + table + " where owner_id = ?", Long.class, owner)).isZero();
        }
        assertThat(jdbc.queryForObject("select count(*) from statement_rows where batch_id = ?", Long.class, batch.batchId())).isZero();
        assertThat(jdbc.queryForObject("select count(*) from user_access_tokens where user_id = ?", Long.class, owner)).isZero();
        assertThat(transactions.get(other, otherTransaction.id()).amount()).isEqualByComparingTo("4");
        assertThat(categories.list(other, false)).filteredOn(CategoryResponse::standard).hasSize(10);
        mvc.perform(get("/api/v1/goals").header("Authorization", "Bearer " + token)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/goals").header("Authorization", "Bearer " + secondToken)).andExpect(status().isUnauthorized());
        assertThatThrownBy(() -> auth.login(new LoginRequest(user.getEmail(), "password123")))
                .isInstanceOf(org.springframework.security.authentication.BadCredentialsException.class);
    }


    @Test
    void statementAndSummaryHttpEndpointsValidateRequests() throws Exception {
        var account = accountRepository.findById(owner).orElseThrow();
        var token = auth.login(new LoginRequest(account.getEmail(), "password123")).accessToken();
        var category = categories.create(owner, new CategoryRequest("HTTP import", CategoryType.EXPENSE));
        var file = new org.springframework.mock.web.MockMultipartFile("file", "test.pdf", "application/pdf",
                statementPdf("DATE;DESCRIPTION;AMOUNT;TYPE;CATEGORY",
                        "27.11.2026;HTTP store;15.50;EXPENSE;HTTP import"));
        var uploaded = mvc.perform(multipart("/api/v1/statements").file(file)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        var mapper = new com.fasterxml.jackson.databind.ObjectMapper();
        var batch = mapper.readTree(uploaded);
        String batchId = batch.path("batchId").asText();
        long rowId = batch.path("rows").get(0).path("id").asLong();
        String corrected = """
                {"rows":[{"rowId":%d,"transaction":{"amount":15.50,"type":"EXPENSE","categoryId":%d,
                "description":"HTTP store","transactionDate":"2026-11-27","source":"CARD"},
                "acceptPossibleDuplicate":false}]}
                """.formatted(rowId, category.id());
        mvc.perform(post("/api/v1/statements/" + batchId + "/confirm")
                        .header("Authorization", "Bearer " + token).contentType("application/json").content(corrected))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rows[0].transactionId").isNumber());
        mvc.perform(get("/api/v1/transactions/summary").param("source", "CARD")
                        .param("categoryId", category.id().toString())
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andExpect(jsonPath("$.expenses").value(15.50));
        mvc.perform(get("/api/v1/transactions").param("source", "CASH")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
        mvc.perform(post("/api/v1/transactions").header("Authorization", "Bearer " + token)
                        .contentType("application/json").content("""
                                {"amount":1000000000,"type":"EXPENSE","categoryId":%d,
                                "transactionDate":"2026-11-27","source":"CARD"}
                                """.formatted(category.id())))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/v1/statements/" + batchId + "/confirm")
                        .header("Authorization", "Bearer " + token).contentType("application/json").content("{\"rows\":[]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(multipart("/api/v1/statements").header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());
        mvc.perform(delete("/api/v1/account").header("Authorization", "Bearer " + token)
                        .contentType("application/json").content("{\"confirmed\":false,\"password\":\"password123\"}"))
                .andExpect(status().isBadRequest());
        assertThat(accountRepository.existsById(owner)).isTrue();
    }

    @Test
    void parallelImportConfirmationsSaveTheBatchOnce() throws Exception {
        var category = categories.create(owner, new CategoryRequest("Concurrent import", CategoryType.EXPENSE));
        var preview = statements.upload(owner, statementPdf("DATE;DESCRIPTION;AMOUNT;TYPE;CATEGORY",
                "27.11.2026;Concurrent store;12.50;EXPENSE;Concurrent import"));
        var request = confirmRows(new com.budgetplanner.statement.dto.StatementConfirmationRequest.ConfirmedRow(
                preview.rows().getFirst().id(), expense(category.id(), "12.50", TODAY), false));
        try (var executor = java.util.concurrent.Executors.newFixedThreadPool(2)) {
            var ready = new java.util.concurrent.CountDownLatch(2);
            var start = new java.util.concurrent.CountDownLatch(1);
            java.util.concurrent.Callable<com.budgetplanner.statement.dto.StatementPreviewResponse> confirm = () -> {
                ready.countDown();
                if (!start.await(10, java.util.concurrent.TimeUnit.SECONDS)) {
                    throw new IllegalStateException("Import confirmation barrier timed out");
                }
                return statements.confirm(owner, preview.batchId(), request);
            };
            var first = executor.submit(confirm);
            var second = executor.submit(confirm);
            assertThat(ready.await(10, java.util.concurrent.TimeUnit.SECONDS)).isTrue();
            start.countDown();
            var firstResult = first.get(15, java.util.concurrent.TimeUnit.SECONDS);
            var secondResult = second.get(15, java.util.concurrent.TimeUnit.SECONDS);
            assertThat(firstResult.rows().getFirst().transactionId())
                    .isEqualTo(secondResult.rows().getFirst().transactionId());
        }
        assertThat(transactions.list(owner, null, null, null, null, PageRequest.of(0, 20)).getTotalElements()).isEqualTo(1);
    }


    private byte[] sberPeriodPdf(String filename) throws java.io.IOException {
        var resource = new org.springframework.core.io.ClassPathResource("statements/" + filename);
        try (var input = resource.getInputStream()) {
            return input.readAllBytes();
        }
    }

    @Test
    void periodStatementsReusePreviewConfirmationAndDetectOverlappingPeriods() throws Exception {
        var food = categories.list(owner, false).stream().filter(c -> c.name().equals("Еда")).findFirst().orElseThrow();
        var cafe = categories.create(owner, new CategoryRequest("Кафе и кофе", CategoryType.EXPENSE));
        byte[] file = sberPeriodPdf("sber-period.pdf");
        var preview = statements.upload(owner, file);

        assertThat(preview.rows()).hasSize(3);
        assertThat(preview.rows().getFirst().categoryId()).isEqualTo(food.id());
        assertThat(preview.rows().get(1).categoryId()).isEqualTo(cafe.id());
        assertThat(preview.rows().getLast().categoryId()).isNull();
        assertThat(preview.rows().getLast().type()).isEqualTo(CategoryType.INCOME);
        assertThat(preview.rows().getLast().errors()).contains("Select an active category");
        assertThat(preview.rows()).allSatisfy(row ->
                assertThat(row.rawText()).doesNotContain("DEMO CLIENT", "****", "00000 000", "012345"));

        var selected = preview.rows().subList(0, 2).stream().map(row ->
                new com.budgetplanner.statement.dto.StatementConfirmationRequest.ConfirmedRow(row.id(),
                        new TransactionRequest(row.amount(), row.type(), row.categoryId(), row.description(),
                                row.transactionDate(), com.budgetplanner.transaction.entity.TransactionSource.CARD), false))
                .toList();
        var request = new com.budgetplanner.statement.dto.StatementConfirmationRequest(selected);
        var confirmed = statements.confirm(owner, preview.batchId(), request);
        assertThat(confirmed.rows().subList(0, 2)).allSatisfy(row -> assertThat(row.transactionId()).isNotNull());
        assertThat(confirmed.rows().getLast().transactionId()).isNull();
        assertThat(statements.upload(owner, file).batchId()).isEqualTo(preview.batchId());
        statements.confirm(owner, preview.batchId(), request);
        assertThat(transactions.summary(owner, null, null, null, null, null).expenses()).isEqualByComparingTo("190.25");
        assertThat(transactions.summary(owner, null, null, null, null, null).income()).isEqualByComparingTo("0");

        var overlap = statements.upload(owner, sberPeriodPdf("sber-period-overlap.pdf"));
        assertThat(overlap.rows()).hasSize(1).allSatisfy(row -> assertThat(row.possibleDuplicate()).isTrue());
        var duplicate = overlap.rows().getFirst();
        var duplicateRequest = confirmRows(new com.budgetplanner.statement.dto.StatementConfirmationRequest.ConfirmedRow(
                duplicate.id(), new TransactionRequest(duplicate.amount(), duplicate.type(), duplicate.categoryId(),
                duplicate.description(), duplicate.transactionDate()), false));
        assertThatThrownBy(() -> statements.confirm(owner, overlap.batchId(), duplicateRequest))
                .isInstanceOf(BusinessConflictException.class);
        assertThat(transactions.list(owner, null, null, null, null, PageRequest.of(0, 20)).getTotalElements()).isEqualTo(2);
    }

    @Test
    void invalidPeriodTotalsDoNotCreatePartialImportBatches() throws Exception {
        long before = jdbc.queryForObject("select count(*) from statement_batches where owner_id = ?", Long.class, owner);
        byte[] broken = sberPeriodPdf("sber-period-invalid.pdf");

        assertThatThrownBy(() -> statements.upload(owner, broken))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("totals");
        assertThat(jdbc.queryForObject("select count(*) from statement_batches where owner_id = ?", Long.class, owner))
                .isEqualTo(before);
        assertThat(transactions.list(owner, null, null, null, null, PageRequest.of(0, 20)).getTotalElements()).isZero();
    }
}
