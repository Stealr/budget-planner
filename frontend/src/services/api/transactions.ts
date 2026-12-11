import {
    Transaction,
    TransactionInput,
    TransactionQuery,
    TransactionSummary,
    transactionPageSize,
} from '../../types/transactions';
import { apiClient } from '../apiClient';

export async function getTransactions(filters: TransactionQuery, signal?: AbortSignal) {
    const { page, ...values } = filters;
    const params = new URLSearchParams({ page: String(page), size: String(transactionPageSize) });

    for (const [key, value] of Object.entries(values)) {
        if (value !== undefined) params.set(key, String(value));
    }

    params.append('sort', 'transactionDate,desc');
    params.append('sort', 'id,desc');
    const { data } = await apiClient.get<{ content: Transaction[]; totalElements: number }>(
        `v1/transactions?${params}`,
        {
            signal,
        },
    );

    return data;
}

export async function createTransaction(body: TransactionInput) {
    const { data } = await apiClient.post<Transaction>('v1/transactions', body);

    return data;
}

export async function updateTransaction({ id, body }: { id: number; body: TransactionInput }) {
    const { data } = await apiClient.put<Transaction>(`v1/transactions/${id}`, body);

    return data;
}

export async function deleteTransaction(id: number) {
    const { data } = await apiClient.delete<void>(`v1/transactions/${id}`);

    return data;
}

export async function getTransactionSummary(filters: TransactionQuery, signal?: AbortSignal) {
    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(filters)) {
        if (key !== 'page' && value !== undefined) params.set(key, String(value));
    }

    const { data } = await apiClient.get<TransactionSummary>(`v1/transactions/summary?${params}`, {
        signal,
    });

    return data;
}
