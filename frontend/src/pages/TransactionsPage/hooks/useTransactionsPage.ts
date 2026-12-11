import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';

import { useGetCategoriesQuery } from '../../../hooks/api/categories';
import { useTransactionSummary } from '../../../hooks/api/transactions';
import {
    useDeleteTransactionMutation,
    useGetTransactionsQuery,
} from '../../../hooks/api/transactions';
import { transactionPageSize, type Transaction } from '../../../types/transactions';
import type { LimitWarning } from '../../../types/limits';
import { filtersSchema, filtersToQuery, readFilters, readPage } from './filters';

export function useTransactionsPage() {
    const [params, setParams] = useSearchParams();
    const location = useLocation();

    const page = readPage(params);
    const rawFilters = readFilters(params);
    const filters = filtersSchema.safeParse(rawFilters);

    const categories = useGetCategoriesQuery(true);
    const transactions = useGetTransactionsQuery(
        filters.success ? filtersToQuery(filters.data, page) : { page },
        filters.success,
    );
    const summary = useTransactionSummary(
        filters.success ? filtersToQuery(filters.data, 0) : { page: 0 },
        filters.success,
    );

    const [editor, setEditor] = useState<{ transaction: Transaction | null } | null>(null);
    const [deleting, setDeleting] = useState<Transaction | null>(null);

    const removal = useDeleteTransactionMutation();

    const [notice, setNotice] = useState('');
    const [warning, setWarning] = useState<LimitWarning | null>(null);

    const lastPage = Math.max(
        0,
        Math.ceil((transactions.data?.totalElements ?? 0) / transactionPageSize) - 1,
    );
    const correctingPage = filters.success && !!transactions.data && page > lastPage;
    const correctedParams = new URLSearchParams(params);

    if (lastPage) correctedParams.set('page', String(lastPage));
    else correctedParams.delete('page');

    const filtered = Object.values(rawFilters).some(Boolean);

    function changePage(nextPage: number) {
        const next = new URLSearchParams(params);

        if (nextPage) next.set('page', String(nextPage));
        else next.delete('page');

        setParams(next);
    }

    async function confirmDelete() {
        if (!deleting || removal.isPending) return;

        try {
            await removal.mutateAsync(deleting.id);
            setDeleting(null);
            setWarning(null);
            setNotice('Операция удалена.');
        } catch {
            return;
        }
    }

    return {
        summary,
        params,
        setParams,
        location,
        page,
        rawFilters,
        filters,
        categories,
        transactions,
        editor,
        setEditor,
        deleting,
        setDeleting,
        removal,
        notice,
        setNotice,
        warning,
        setWarning,
        correctingPage,
        correctedParams,
        filtered,
        changePage,
        confirmDelete,
    };
}
