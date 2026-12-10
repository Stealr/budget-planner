import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/useAuth';
import {
  createTransaction,
  deleteTransaction,
  getTransactions,
  updateTransaction,
} from '../../services/api/transactions';
import { TransactionQuery } from '../../transactions/types';
import { useResourceMutation } from './useResourceMutation';

const dependencies = ['Transactions', 'Dashboard', 'Limits'] as const;
export function useGetTransactionsQuery(filters: TransactionQuery, enabled = true) {
  const { request, session, generation } = useAuth();
  return useQuery({
    queryKey: ['Transactions', generation, filters],
    queryFn: ({ signal }) => getTransactions(request, filters, signal),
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
