import { CategoryType } from './categories';
import type { LimitWarning } from './limits';

export type TransactionInput = {
    source: TransactionSource;
    amount: number;
    type: CategoryType;
    categoryId: number;
    description: string;
    transactionDate: string;
};
export type Transaction = Omit<TransactionInput, 'description'> & {
    id: number;
    description: string | null;
    categoryName: string;
    createdAt: string;
    limitWarning?: LimitWarning;
};
export type TransactionQuery = {
    page: number;
    source?: TransactionSource;
    type?: CategoryType;
    categoryId?: number;
    dateFrom?: string;
    dateTo?: string;
};

export const transactionPageSize = 20;

export type TransactionSource = 'CARD' | 'CASH';

export const sourceLabels = { CARD: 'Карта', CASH: 'Наличные' };

export type TransactionSummary = { income: number; expenses: number; difference: number };
