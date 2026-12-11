import type { TransactionInput } from './transactions';

export type StatementRow = {
    id: number;
    rowNumber: number;
    rawText: string;
    transactionDate: string | null;
    description: string | null;
    amount: number | null;
    type: TransactionInput['type'] | null;
    bankCategory: string | null;
    categoryId: number | null;
    source: TransactionInput['source'];
    errors: string[];
    possibleDuplicate: boolean;
    transactionId: number | null;
};
export type StatementPreview = {
    batchId: string;
    confirmedAt: string | null;
    rows: StatementRow[];
};
export type ConfirmedRow = {
    rowId: number;
    transaction: TransactionInput;
    acceptPossibleDuplicate: boolean;
};
