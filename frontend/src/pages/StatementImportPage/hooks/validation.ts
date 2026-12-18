import { z } from 'zod';

import type { Category } from '../../../types/categories';
import type { ConfirmedRow, StatementRow } from '../../../types/statements';
import { amountSchema, amountToNumber } from '../../../utils/format';

export type RowDraft = {
    id: number;
    selected: boolean;
    date: string;
    description: string;
    amount: string;
    type: '' | 'INCOME' | 'EXPENSE';
    categoryId: string;
    acceptDuplicate: boolean;
    possibleDuplicate: boolean;
    errors: string[];
    bankCategory: string | null;
};

const schema = z.object({
    date: z.iso.date({ error: 'Укажите дату операции' }),
    description: z.string().trim().min(1, 'Проверьте описание').max(500),
    amount: amountSchema,
    type: z.enum(['INCOME', 'EXPENSE'], { error: 'Выберите доход или расход' }),
    categoryId: z.string().regex(/^[1-9]\d*$/, 'Выберите категорию'),
});

export function draftFromRow(row: StatementRow): RowDraft {
    return {
        id: row.id,
        selected: !row.possibleDuplicate && !row.transactionId,
        date: row.transactionDate ?? '',
        description: row.description ?? '',
        amount: row.amount === null ? '' : String(row.amount).replace('.', ','),
        type: row.type ?? '',
        categoryId: row.categoryId ? String(row.categoryId) : '',
        acceptDuplicate: false,
        possibleDuplicate: row.possibleDuplicate,
        errors: row.errors,
        bankCategory: row.bankCategory,
    };
}

export function validateRow(row: RowDraft, categories: Category[]) {
    const parsed = schema.safeParse(row);

    if (!parsed.success) return parsed.error.issues.map((i) => i.message);

    const category = categories.find((c) => c.id === Number(row.categoryId));
    const errors = [];

    if (!category || category.archivedAt || category.type !== row.type)
        errors.push('Выберите активную категорию нужного типа');
    if (row.possibleDuplicate && !row.acceptDuplicate)
        errors.push('Подтвердите сохранение возможного дубля');

    return errors;
}

export function confirmedRow(row: RowDraft): ConfirmedRow {
    return {
        rowId: row.id,
        acceptPossibleDuplicate: row.acceptDuplicate,
        transaction: {
            transactionDate: row.date,
            description: row.description.trim(),
            amount: amountToNumber(row.amount.trim()),
            type: row.type as 'INCOME' | 'EXPENSE',
            categoryId: Number(row.categoryId),
            source: 'CARD',
        },
    };
}

export const importErrors: Record<string, string> = {
    'Invalid date': 'Не распознана дата',
    'Invalid amount': 'Не распознана сумма',
    'Select income or expense': 'Выберите доход или расход',
    'Review description': 'Проверьте описание',
    'Select an active category': 'Выберите активную категорию',
};
