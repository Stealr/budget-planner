import { useQuery } from '@tanstack/react-query';

import { useAuth } from '../../contexts/auth/useAuth';
import {
    createTransaction,
    deleteTransaction,
    getTransactions,
    getTransactionSummary,
    updateTransaction,
} from '../../services/api/transactions';
import { TransactionQuery } from '../../types/transactions';
import { useResourceMutation } from './useResourceMutation';

const dependencies = ['Transactions', 'Dashboard', 'Limits'] as const;

export function useGetTransactionsQuery(filters: TransactionQuery, enabled = true) {
    const { session, generation } = useAuth();

    return useQuery({
        queryKey: ['Transactions', generation, filters],
        queryFn: ({ signal }) => getTransactions(filters, signal),
        enabled: !!session && enabled,
    });
}

export function useCreateTransactionMutation() {
    return useResourceMutation(createTransaction, dependencies);
}

export function useUpdateTransactionMutation() {
    return useResourceMutation(updateTransaction, dependencies);
}

export function useDeleteTransactionMutation() {
    return useResourceMutation(deleteTransaction, dependencies);
}

export function useTransactionSummary(filters: TransactionQuery, enabled = true) {
    const { session, generation } = useAuth();

    const conditions = { ...filters, page: 0 };

    return useQuery({
        queryKey: ['Transactions', generation, 'summary', conditions],
        queryFn: ({ signal }) => getTransactionSummary(conditions, signal),
        enabled: !!session && enabled,
    });
}
