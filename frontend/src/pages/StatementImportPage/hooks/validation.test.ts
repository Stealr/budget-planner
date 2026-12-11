import { describe, expect, it } from 'vitest';

import { categoryFixtures } from '../../../test/budgetApi';
import type { StatementRow } from '../../../types/statements';
import { confirmedRow, draftFromRow, validateRow } from './validation';

const row: StatementRow = {
    id: 1,
    rowNumber: 1,
    rawText: '',
    transactionDate: '2026-12-11',
    description: 'Покупка',
    amount: 125.45,
    type: 'EXPENSE',
    bankCategory: null,
    categoryId: 1,
    source: 'CARD',
    errors: [],
    possibleDuplicate: false,
    transactionId: null,
};

describe('statement review', () => {
    it('keeps duplicates unselected until the user explicitly accepts them', () => {
        const draft = draftFromRow({ ...row, possibleDuplicate: true });
        expect(draft.selected).toBe(false);
        expect(validateRow(draft, categoryFixtures)).toContain(
            'Подтвердите сохранение возможного дубля',
        );
        expect(
            validateRow({ ...draft, selected: true, acceptDuplicate: true }, categoryFixtures),
        ).toEqual([]);
    });

    it.each([
        { amount: '0' },
        { amount: '1,001' },
        { date: '2026-02-30' },
        { type: '' as const },
        { categoryId: '4' },
        { categoryId: '3' },
    ])('rejects invalid corrected fields %#', (patch) => {
        expect(
            validateRow({ ...draftFromRow(row), ...patch }, categoryFixtures).length,
        ).toBeGreaterThan(0);
    });

    it('converts the corrected row to an exact request with card source', () => {
        const draft = { ...draftFromRow(row), amount: '123,45' };
        expect(confirmedRow(draft)).toEqual({
            rowId: 1,
            acceptPossibleDuplicate: false,
            transaction: {
                transactionDate: '2026-12-11',
                description: 'Покупка',
                amount: 123.45,
                type: 'EXPENSE',
                categoryId: 1,
                source: 'CARD',
            },
        });
    });
});
