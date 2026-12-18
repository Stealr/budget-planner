package com.budgetplanner.statement.parser;

import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;

class PdfStatementParserTest {
    private final PdfStatementParser parser = new PdfStatementParser();

    @Test
    void keepsBadRowsInPreviewWithoutInventingValues() {
        var rows = parser.parseText("""
                Bank statement
                DATE;DESCRIPTION;AMOUNT;TYPE;CATEGORY
                29.02.2024;Store;1 234,56;EXPENSE;Food
                29.02.2025;Store;-1.00;invalid;Other
                broken line
                """);
        assertThat(rows).hasSize(3);
        assertThat(rows.getFirst().transactionDate()).isEqualTo("2024-02-29");
        assertThat(rows.getFirst().amount()).isEqualByComparingTo("1234.56");
        assertThat(rows.get(1).transactionDate()).isNull();
        assertThat(rows.get(1).amount()).isNull();
        assertThat(rows.get(1).type()).isNull();
        assertThat(rows.get(2).rawText()).isEqualTo("broken line");
    }

    @Test
    void rejectsUnsupportedLayoutsAndUnreadablePdf() {
        assertThatThrownBy(() -> parser.parseText("DATE;AMOUNT\n27.11.2026;100"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> parser.parse(new byte[]{1, 2, 3})).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void invalidPrecisionAndOversizedFieldsAreReviewable() {
        var rows = parser.parseText("DATE;DESCRIPTION;AMOUNT;TYPE;CATEGORY\n"
                + "27.11.2026;" + "x".repeat(501) + ";1.001;EXPENSE;" + "y".repeat(101));
        assertThat(rows.getFirst().description()).isNull();
        assertThat(rows.getFirst().amount()).isNull();
        assertThat(rows.getFirst().bankCategory()).isNull();
    }
}
