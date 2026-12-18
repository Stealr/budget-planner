package com.budgetplanner.statement.parser;

import com.budgetplanner.category.entity.CategoryType;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Component;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Component
public class PdfStatementParser {
    private static final String HEADER = "DATE;DESCRIPTION;AMOUNT;TYPE;CATEGORY";
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd.MM.uuuu")
            .withResolverStyle(ResolverStyle.STRICT);

    public List<ParsedStatementRow> parse(byte[] bytes) {
        try (var pdf = Loader.loadPDF(bytes)) {
            if (pdf.isEncrypted() || pdf.getNumberOfPages() > 100) {
                throw new IllegalArgumentException("PDF must be unencrypted and contain at most 100 pages");
            }
            var stripper = new PDFTextStripper();
            stripper.setSortByPosition(false);
            String text = stripper.getText(pdf);
            if (SberStatementParser.supports(text)) {
                stripper.setSortByPosition(true);
                return SberStatementParser.parse(stripper.getText(pdf));
            }
            if (text.contains("Справка по операции") && text.contains("Сбербанк")) {
                List<ParsedStatementRow> result = new ArrayList<>();
                for (int page = 1; page <= pdf.getNumberOfPages(); page++) {
                    stripper.setStartPage(page);
                    stripper.setEndPage(page);
                    String pageText = stripper.getText(pdf);
                    if (!pageText.contains("Справка по операции")) {
                        throw new IllegalArgumentException("Each PDF page must contain an operation certificate");
                    }
                    result.add(SberOperationParser.parse(pageText, page));
                }
                return result;
            }
            return parseText(text);
        } catch (IOException exception) {
            throw new IllegalArgumentException("Cannot read PDF statement");
        }
    }

    public List<ParsedStatementRow> parseText(String text) {
        List<ParsedStatementRow> rows = new ArrayList<>();
        boolean foundHeader = false;
        int lineNumber = 0;
        for (String line : text.lines().toList()) {
            lineNumber++;
            String raw = line.strip();
            if (raw.isEmpty()) {
                continue;
            }
            if (HEADER.equalsIgnoreCase(raw)) {
                foundHeader = true;
                continue;
            }
            if (!foundHeader) {
                continue;
            }
            if (rows.size() >= 2000 || raw.length() > 4000) {
                throw new IllegalArgumentException("Statement exceeds the supported row or line size");
            }
            String[] fields = raw.split(";", -1);
            rows.add(parseRow(lineNumber, raw, fields));
        }
        if (!foundHeader || rows.isEmpty()) {
            throw new IllegalArgumentException("Unsupported PDF layout. Expected header " + HEADER);
        }
        return rows;
    }

    private ParsedStatementRow parseRow(int rowNumber, String raw, String[] fields) {
        if (fields.length != 5) {
            return new ParsedStatementRow(rowNumber, raw, null, null, null, null, null);
        }
        return new ParsedStatementRow(rowNumber, raw, date(fields[0]), shorten(fields[1], 500),
                amount(fields[2]), type(fields[3]), shorten(fields[4], 100));
    }

    private static LocalDate date(String value) {
        try {
            return LocalDate.parse(value.strip(), DATE);
        } catch (DateTimeParseException exception) {
            return null;
        }
    }

    private static BigDecimal amount(String value) {
        try {
            String normalized = value.replace(" ", "").replace("\u00a0", "").replace(',', '.').strip();
            BigDecimal amount = new BigDecimal(normalized);
            return amount.scale() <= 2 && amount.signum() > 0
                    && amount.compareTo(new BigDecimal("999999999.99")) <= 0 ? amount : null;
        } catch (NumberFormatException exception) {
            return null;
        }
    }

    private static CategoryType type(String value) {
        return switch (value.strip().toUpperCase(Locale.ROOT)) {
            case "INCOME", "ДОХОД" -> CategoryType.INCOME;
            case "EXPENSE", "РАСХОД" -> CategoryType.EXPENSE;
            default -> null;
        };
    }

    private static String shorten(String value, int maximum) {
        return value.strip().length() <= maximum ? value.strip() : null;
    }
}
