import { useState } from 'react';
import { useSearchParams } from 'react-router';

import { useGetCategoriesQuery } from '../../../hooks/api/categories';
import { useDeleteMonthlyLimitMutation, useGetMonthlyLimitsQuery } from '../../../hooks/api/limits';
import { today } from '../../../utils/format';
import type { MonthlyLimit } from '../../../types/limits';
import { formatMonth, monthSchema } from '../../../utils/month';

type Editor = { month: string; limit: MonthlyLimit | null; limits: MonthlyLimit[] };

export function useLimitsPage() {
    const [params, setParams] = useSearchParams();

    const month = params.get('month') ?? today().slice(0, 7);
    const validMonth = monthSchema.safeParse(month).success;

    const limits = useGetMonthlyLimitsQuery(month, validMonth);
    const categories = useGetCategoriesQuery(true);

    const [editor, setEditor] = useState<Editor | null>(null);
    const [deleting, setDeleting] = useState<MonthlyLimit | null>(null);

    const removal = useDeleteMonthlyLimitMutation();

    const [notice, setNotice] = useState('');

    function openEditor(limit: MonthlyLimit | null) {
        setEditor({ month, limit, limits: limits.data ?? [] });
    }

    async function confirmDelete() {
        if (!deleting || removal.isPending) return;

        try {
            await removal.mutateAsync({ categoryId: deleting.categoryId, month: deleting.month });
            setNotice(
                `Лимит удалён: ${deleting.categoryName}, ${formatMonth(deleting.month)}. Операции сохранены.`,
            );
            setDeleting(null);
        } catch {
            return;
        }
    }

    return {
        params,
        setParams,
        month,
        validMonth,
        limits,
        categories,
        editor,
        setEditor,
        deleting,
        setDeleting,
        removal,
        notice,
        setNotice,
        openEditor,
        confirmDelete,
    };
}
