package com.budgetplanner.statement.parser;

import com.budgetplanner.category.entity.CategoryType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class SberStatementParser {
    private static final String MONEY = "[+−–-]?\\s*\\d[\\d ]*,\\d{2}";
    private static final String DATE = "\\d{2}\\.\\d{2}\\.\\d{4}";
    private static final Pattern PERIOD = Pattern.compile("За период\\s+(" + DATE + ")\\s*[—–-]\\s*(" + DATE + ")");
    private static final Pattern ROW = Pattern.compile("^(" + DATE + ")\\s+\\d{2}:\\d{2}\\s+(.+?)\\s+(" + MONEY + ")\\s+(" + MONEY + ")$");
    private static final Pattern ROW_START = Pattern.compile("^" + DATE + "\\s+\\d{2}:\\d{2}.*");
    private static final Pattern DESCRIPTION = Pattern.compile("^" + DATE + "\\s+\\d{1,12}\\s+(.+)$");
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd.MM.uuuu")
            .withResolverStyle(ResolverStyle.STRICT);
    private static final BigDecimal MAX_AMOUNT = new BigDecimal("999999999.99");
    private static final int MAX_ROWS = 2000;

    private SberStatementParser() {}

    public static boolean supports(String text) {
        String lower = normalize(text).toLowerCase(Locale.ROOT).replace('ё', 'е');
        return lower.contains("сбербанк") && lower.contains("расшифровка операций")
                && (lower.contains("выписка по платежному счету")
                || lower.contains("выписка по счету дебетовой карты"));
    }

    public static List<ParsedStatementRow> parse(String text) {
        String normalized = normalize(text);
        var period = PERIOD.matcher(normalized);
        if (!period.find()) {
            throw invalid("Statement period is missing");
        }
        LocalDate from = date(period.group(1));
        LocalDate to = date(period.group(2));
        if (from.isAfter(to)) {
            throw invalid("Statement period is invalid");
        }
        if (!Pattern.compile("(?m)^Валюта\\s+Российский рубль\\s*$").matcher(normalized).find()) {
            throw invalid("Only RUB account statements are supported");
        }

        List<ParsedStatementRow> result = new ArrayList<>();
        Operation operation = null;
        boolean table = false;
        for (String raw : normalized.lines().toList()) {
            String line = raw.strip();
            if (line.startsWith("ДАТА ОПЕРАЦИИ (МСК)")) {
                table = true;
                continue;
            }
            if (endsTable(line)) {
                table = false;
                continue;
            }
            if (!table || line.isBlank() || isHeading(line)) {
                continue;
            }
            if (line.length() > 4000) throw invalid("Statement line is too long");

            var row = ROW.matcher(line);
            if (row.matches()) {
                if (operation != null) result.add(operation.finish(result.size() + 1));
                if (result.size() >= MAX_ROWS) throw invalid("Statement contains too many operations");
                LocalDate transactionDate = date(row.group(1));
                if (transactionDate.isBefore(from) || transactionDate.isAfter(to)) {
                    throw invalid("Operation date is outside the statement period");
                }
                operation = new Operation(transactionDate, row.group(2), row.group(3));
                continue;
            }
            if (ROW_START.matcher(line).matches()) {
                throw invalid("An operation row could not be read completely");
            }
            if (operation == null) {
                throw invalid("Unexpected content before the first operation");
            }
            var description = DESCRIPTION.matcher(line);
            operation.append(description.matches() ? description.group(1) : line);
        }
        if (operation != null) result.add(operation.finish(result.size() + 1));
        if (result.isEmpty()) throw invalid("No operations were found");

        validateTotals(normalized, result);
        return List.copyOf(result);
    }

    private static boolean endsTable(String line) {
        return line.startsWith("Продолжение на следующей странице")
                || line.startsWith("Для проверки подлинности документа")
                || line.startsWith("Дата формирования документа")
                || line.startsWith("Документ подписан")
                || line.startsWith("ПАО Сбербанк")
                || line.startsWith("Выписка по ");
    }

    private static boolean isHeading(String line) {
        return line.startsWith("Дата обработки") || line.startsWith("и код авторизации")
                || line.startsWith("Описание операции") || line.startsWith("Сумма в валюте")
                || line.matches("операции[²2]?") || line.startsWith("В валюте сч")
                || line.startsWith("ДАТА ОПЕРАЦИИ") || line.equals("КАТЕГОРИЯ")
                || line.startsWith("СУММА В ВАЛЮТЕ") || line.equals("ОСТАТОК СРЕДСТВ");
    }

    private static String normalize(String text) {
        return text.replace('\u00a0', ' ').replace('\u202f', ' ').replace('\r', '\n')
                .replaceAll("[\\t ]+", " ");
    }

    private static LocalDate date(String value) {
        try {
            return LocalDate.parse(value, DATE_FORMAT);
        } catch (DateTimeParseException exception) {
            throw invalid("An operation or period date is invalid");
        }
    }

    private static BigDecimal amount(String value) {
        try {
            BigDecimal amount = new BigDecimal(value.replace(" ", "").replace(',', '.')
                    .replace('−', '-').replace('–', '-'));
            if (amount.abs().compareTo(MAX_AMOUNT) > 0) throw invalid("An amount exceeds the supported range");
            return amount;
        } catch (NumberFormatException exception) {
            throw invalid("An amount could not be read");
        }
    }

    private static void validateTotals(String text, List<ParsedStatementRow> rows) {
        BigDecimal credits = BigDecimal.ZERO;
        BigDecimal debits = BigDecimal.ZERO;
        for (var row : rows) {
            if (row.type() == CategoryType.INCOME) credits = credits.add(row.amount());
            else debits = debits.add(row.amount());
        }
        if (credits.compareTo(total(text, "Пополнение")) != 0
                || debits.compareTo(total(text, "Списание")) != 0) {
            throw invalid("Operation totals do not match the statement summary");
        }
    }

    private static BigDecimal total(String text, String label) {
        int table = text.indexOf("ДАТА ОПЕРАЦИИ");
        if (table < 0) throw invalid("Statement table is missing");
        Matcher matcher = Pattern.compile("(?m)(?:^| )" + label + "\\s+(" + MONEY + ")\\s*$")
                .matcher(text.substring(0, table));
        if (!matcher.find()) throw invalid("Statement summary is missing");
        BigDecimal value = amount(matcher.group(1));
        if (value.signum() < 0) throw invalid("Statement summary is invalid");
        return value;
    }

    private static IllegalArgumentException invalid(String reason) {
        return new IllegalArgumentException("Cannot read Sber period statement: " + reason);
    }

    private static final class Operation {
        private final LocalDate date;
        private final String category;
        private final BigDecimal amount;
        private final CategoryType type;
        private final StringBuilder description = new StringBuilder();

        private Operation(LocalDate date, String category, String signedAmount) {
            this.date = date;
            this.category = category.strip();
            this.amount = amount(signedAmount).abs();
            this.type = signedAmount.strip().startsWith("+") ? CategoryType.INCOME : CategoryType.EXPENSE;
            if (this.amount.signum() <= 0 || this.category.length() > 100) throw invalid("An operation is invalid");
        }

        private void append(String line) {
            if (description.length() + line.length() > 4000) throw invalid("Operation description is too long");
            if (!description.isEmpty()) description.append(' ');
            description.append(line);
        }

        private ParsedStatementRow finish(int number) {
            String merchant = description.toString()
                    .replaceFirst("(?iu)\\s*Операция по (?:карте|сч[её]ту).*", "")
                    .replaceAll("\\*{2,}\\s*\\d+", "").strip().replaceAll("\\s+", " ");
            if (merchant.isBlank() || merchant.length() > 500) throw invalid("Operation description is missing or too long");
            String raw = String.join(" | ", date.toString(), category, merchant,
                    (type == CategoryType.INCOME ? "+" : "-") + amount.toPlainString());
            return new ParsedStatementRow(number, raw, date, merchant, amount, type, category);
        }
    }
}
