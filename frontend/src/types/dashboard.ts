import type { LimitWarning } from './limits';

export type DashboardFilter = { dateFrom: string; dateTo: string; groupBy: 'DAY' | 'WEEK' };
export type Dashboard = DashboardFilter & {
    openingBalance: number;
    balance: number;
    income: number;
    expenses: number;
    reservedForGoals: number;
    availableBalance: number;
    expensesByCategory: { categoryId: number; categoryName: string; amount: number }[];
    trend: { periodStart: string; income: number; expenses: number }[];
    limitWarnings: LimitWarning[];
};
