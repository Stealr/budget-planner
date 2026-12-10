import {
  Transaction,
  TransactionInput,
  TransactionQuery,
  transactionPageSize,
} from '../../transactions/types';
import type { ApiRequest } from './http';

export function getTransactions(
  request: ApiRequest,
  filters: TransactionQuery,
  signal?: AbortSignal,
) {
  const { page, ...values } = filters;
  const params = new URLSearchParams({ page: String(page), size: String(transactionPageSize) });
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) params.set(key, String(value));
  }
  params.append('sort', 'transactionDate,desc');
  params.append('sort', 'id,desc');
  return request<{ content: Transaction[]; totalElements: number }>(`v1/transactions?${params}`, {
    signal,
  });
}
export function createTransaction(request: ApiRequest, body: TransactionInput) {
  return request<Transaction>('v1/transactions', { method: 'POST', body: JSON.stringify(body) });
}
export function updateTransaction(
  request: ApiRequest,
  { id, body }: { id: number; body: TransactionInput },
) {
  return request<Transaction>(`v1/transactions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}
export function deleteTransaction(request: ApiRequest, id: number) {
  return request<void>(`v1/transactions/${id}`, { method: 'DELETE' });
}
