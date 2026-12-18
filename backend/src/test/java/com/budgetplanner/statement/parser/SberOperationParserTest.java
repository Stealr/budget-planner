package com.budgetplanner.statement.parser;

import com.budgetplanner.category.entity.CategoryType;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;

class SberOperationParserTest {
    private static final String RECEIPT = """
            Сформировано в Сбербанк Онлайн
            Справка по операции
            ПАО «Сбербанк» сообщает, что указанная ниже операция списания была
            совершена по платёжному счёту
            Статус операции
            Платёж выполнен
            Описание
            Пятёрочка
            (PYATEROCHKA 5172 MOSCOW RUS)
            Операция совершена
            10 декабря 2026 в 13:10
            Тип операции
            Оплата товаров и услуг
            Сумма в валюте операции
            119,99 ₽
            Сумма в валюте счёта
            119,99 ₽
            Код авторизации
            000000
            """;

    @Test
    void extractsAccountCurrencyAmountAndRussianDate() {
        var row = SberOperationParser.parse(RECEIPT, 1);
        assertThat(row.transactionDate()).isEqualTo("2026-12-10");
        assertThat(row.amount()).isEqualByComparingTo("119.99");
        assertThat(row.type()).isEqualTo(CategoryType.EXPENSE);
        assertThat(row.description()).contains("Пятёрочка", "PYATEROCHKA");
        assertThat(row.bankCategory()).isNull();
        assertThat(row.rawText()).doesNotContain("000000", "платёжному счёту");
    }

    @Test
    void doesNotGuessForeignCurrencyDatesOrUncompletedStatus() {
        var row = SberOperationParser.parse(RECEIPT.replace("119,99 ₽", "119.99 USD")
                .replace("10 декабря", "32 декабря")
                .replace("Платёж выполнен", "Операция отклонена"), 1);
        assertThat(row.amount()).isNull();
        assertThat(row.transactionDate()).isNull();
        assertThat(row.type()).isNull();
    }

    @Test
    void recognizesCreditButLeavesUnknownDirectionForReview() {
        assertThat(SberOperationParser.parse(RECEIPT.replace("операция списания", "операция зачисления"), 1).type())
                .isEqualTo(CategoryType.INCOME);
        assertThat(SberOperationParser.parse(RECEIPT.replace("операция списания", "операция перевода"), 1).type())
                .isNull();
    }
}
