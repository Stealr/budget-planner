package com.budgetplanner.statement.parser;

import com.budgetplanner.category.entity.CategoryType;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.*;

class SberStatementParserTest {
    private static final String STATEMENT = """
            Сформировано в Сбербанк Онлайн
            Выписка по платёжному счёту
            За период 01.12.2026 — 11.12.2026
            Владелец счёта DEMO CLIENT
            Пополнение 2 000,00
            Номер счёта 00000 000 0 0000 0000000 Списание 190,25
            Карты, привязанные к счёту Демо карта •• 0000
            Валюта Российский рубль
            Расшифровка операций
            ДАТА ОПЕРАЦИИ (МСК) КАТЕГОРИЯ СУММА В ВАЛЮТЕ СЧЁТА ОСТАТОК СРЕДСТВ
            Дата обработки1 Описание операции Сумма в валюте В валюте счёта
            и код авторизации операции2
            10.12.2026 20:38 Супермаркеты 119,99 2 809,75
            11.12.2026 012345 DEMO MARKET MOSCOW RUS. Операция по карте
            ****0000
            09.12.2026 15:10 Рестораны и кафе 70,26 2 929,74
            10.12.2026 123456 DEMO CAFE
            MOSCOW RUS. Операция по карте ****0000
            Продолжение на следующей странице
            Для проверки подлинности документа
            до 01.01.2027
            Выписка по платёжному счёту Страница 2 из 2
            ДАТА ОПЕРАЦИИ (МСК) КАТЕГОРИЯ СУММА В ВАЛЮТЕ СЧЁТА ОСТАТОК СРЕДСТВ
            Дата обработки1 Описание операции Сумма в валюте В валюте счёта
            и код авторизации операции2
            08.12.2026 14:30 Перевод СБП +2 000,00 3 000,00
            08.12.2026 654321 Перевод из другого банка. Операция по счету ****0000000
            Дата формирования документа 11.12.2026
            Документ подписан электронной подписью
            ПАО Сбербанк. Служебные сведения
            """;

    @Test
    void readsMultiplePagesAndKeepsOperationDateInsteadOfProcessingDate() {
        var rows = SberStatementParser.parse(STATEMENT);

        assertThat(rows).hasSize(3);
        assertThat(rows).extracting(ParsedStatementRow::rowNumber).containsExactly(1, 2, 3);
        assertThat(rows.getFirst().transactionDate()).isEqualTo("2026-12-10");
        assertThat(rows.getFirst().amount()).isEqualByComparingTo("119.99");
        assertThat(rows.getFirst().type()).isEqualTo(CategoryType.EXPENSE);
        assertThat(rows.getFirst().bankCategory()).isEqualTo("Супермаркеты");
        assertThat(rows.get(1).description()).isEqualTo("DEMO CAFE MOSCOW RUS.");
        assertThat(rows.getLast().type()).isEqualTo(CategoryType.INCOME);
        assertThat(rows.getLast().amount()).isEqualByComparingTo("2000.00");
    }

    @Test
    void doesNotStoreAccountDetailsAuthorizationCodesHeadersOrFooters() {
        assertThat(SberStatementParser.parse(STATEMENT)).allSatisfy(row -> {
            assertThat(row.rawText()).doesNotContain("DEMO CLIENT", "****", "012345", "123456", "00000 000",
                    "Операция по", "подлинности", "Страница", "подписан");
        });
    }

    @Test
    void handlesNonbreakingSpacesAndExplicitDebitSigns() {
        var rows = SberStatementParser.parse(STATEMENT.replace("119,99", "−119,99")
                .replace("70,26", "-70,26").replace("2 000,00", "2\u202f000,00")
                .replace("190,25", "190,25\u00a0"));

        assertThat(rows.getFirst().amount()).isEqualByComparingTo("119.99");
        assertThat(rows.get(1).type()).isEqualTo(CategoryType.EXPENSE);
    }

    @Test
    void rejectsMissingRowsOrInconsistentSummary() {
        assertThatThrownBy(() -> SberStatementParser.parse(STATEMENT.replace("Списание 190,25", "Списание 191,25")))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("totals");
        assertThatThrownBy(() -> SberStatementParser.parse(STATEMENT.replace("Пополнение 2 000,00", "")))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("summary");
    }

    @Test
    void rejectsMalformedRowsInvalidDatesAndForeignAccountCurrency() {
        assertThatThrownBy(() -> SberStatementParser.parse(STATEMENT.replace("119,99 2 809,75", "119 2 809,75")))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("completely");
        assertThatThrownBy(() -> SberStatementParser.parse(STATEMENT.replace("10.12.2026 20:38", "32.12.2026 20:38")))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("date");
        assertThatThrownBy(() -> SberStatementParser.parse(STATEMENT.replace("10.12.2026 20:38", "30.11.2026 20:38")))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("outside");
        assertThatThrownBy(() -> SberStatementParser.parse(STATEMENT.replace("Российский рубль", "Доллар США")))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("RUB");
    }

    @Test
    void rejectsRowsWithoutDescriptionsInsteadOfSilentlyDroppingThem() {
        String broken = STATEMENT.replace("11.12.2026 012345 DEMO MARKET MOSCOW RUS. Операция по карте\n", "")
                .replace("****0000\n", "");
        assertThatThrownBy(() -> SberStatementParser.parse(broken))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("description");
    }

    @Test
    void recognizesOnlyTheSupportedBankLayout() {
        assertThat(SberStatementParser.supports(STATEMENT)).isTrue();
        assertThat(SberStatementParser.supports(STATEMENT.replace("платёжному счёту", "счёту дебетовой карты"))).isTrue();
        assertThat(SberStatementParser.supports(STATEMENT.replace("Сбербанк", "Другой банк"))).isFalse();
    }

    @Test
    void rejectsOversizedLinesBeforeParsingTheirContents() {
        String oversized = STATEMENT.replace("Супермаркеты 119,99", "9".repeat(5000) + " 119,99");
        assertThatThrownBy(() -> SberStatementParser.parse(oversized))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("line is too long");
    }
}
