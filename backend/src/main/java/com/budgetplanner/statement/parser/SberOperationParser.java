package com.budgetplanner.statement.parser;

import com.budgetplanner.category.entity.CategoryType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Locale;
import java.util.regex.Pattern;

/** Sber Online operation certificate with labelled fields, as in the supplied sample. */
public final class SberOperationParser {
    private static final Locale RUSSIAN = Locale.forLanguageTag("ru");
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("d MMMM uuuu", RUSSIAN);
    private static final Pattern DATE_LINE = Pattern.compile("(\\d{1,2}\\s+[а-яё]+\\s+\\d{4})\\s+в\\s+\\d{1,2}:\\d{2}",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern RUB_AMOUNT = Pattern.compile("([\\d \\u00a0]+[,.]\\d{2})\\s*(?:₽|RUB|руб\\.?)",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    private SberOperationParser() {}

    public static ParsedStatementRow parse(String text, int pageNumber) {
        String description = field(text, "Описание", "Операция совершена");
        String dateText = field(text, "Операция совершена", "Тип операции");
        String amountText = field(text, "Сумма в валюте счёта", "Код авторизации");
        String operationType = field(text, "Тип операции", "Сумма в валюте операции");
        LocalDate date = date(dateText);
        BigDecimal amount = amount(amountText);
        CategoryType type = type(text);
        // Keep only transaction fields in storage, excluding account details and customer identity.
        String raw = String.join(" | ", dateText, description, amountText, operationType);
        return new ParsedStatementRow(pageNumber, raw, date,
                description.isBlank() || description.length() > 500 ? null : description,
                amount, type, null);
    }

    private static CategoryType type(String text) {
        String lower = text.toLowerCase(RUSSIAN);
        boolean completed = lower.contains("платёж выполнен") || lower.contains("платеж выполнен")
                || lower.contains("перевод выполнен") || lower.contains("операция выполнена");
        if (!completed) {
            return null;
        }
        if (lower.contains("операция списания")) {
            return CategoryType.EXPENSE;
        }
        if (lower.contains("операция зачисления")) {
            return CategoryType.INCOME;
        }
        return null;
    }

    private static String field(String text, String label, String nextLabel) {
        int start = text.indexOf(label);
        if (start < 0) {
            return "";
        }
        start += label.length();
        int end = text.indexOf(nextLabel, start);
        if (end < 0) {
            return "";
        }
        return text.substring(start, end).strip().replaceAll("\\s+", " ");
    }

    private static LocalDate date(String value) {
        var matcher = DATE_LINE.matcher(value);
        if (!matcher.find()) {
            return null;
        }
        try {
            return LocalDate.parse(matcher.group(1), DATE.withResolverStyle(java.time.format.ResolverStyle.STRICT));
        } catch (DateTimeParseException exception) {
            return null;
        }
    }

    private static BigDecimal amount(String value) {
        var matcher = RUB_AMOUNT.matcher(value);
        if (!matcher.find()) {
            return null;
        }
        var amount = new BigDecimal(matcher.group(1).replace(" ", "").replace("\u00a0", "").replace(',', '.'));
        return amount.signum() > 0 && amount.compareTo(new BigDecimal("999999999.99")) <= 0 ? amount : null;
    }
}
