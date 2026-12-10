import { CategoryType } from '../categories/types';

import type { LimitWarning } from '../limits/types';
export type TransactionInput = {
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
  type?: CategoryType;
  categoryId?: number;
  dateFrom?: string;
  dateTo?: string;
};
export const transactionPageSize = 20;
