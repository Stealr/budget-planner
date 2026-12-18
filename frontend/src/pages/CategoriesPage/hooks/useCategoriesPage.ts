import { useState } from 'react';
import { useSearchParams } from 'react-router';

import {
    useArchiveCategoryMutation,
    useDeleteCategoryMutation,
    useGetCategoriesQuery,
} from '../../../hooks/api/categories';
import { type Category } from '../../../types/categories';

type Confirmation = { category: Category; action: 'archive' | 'delete' };

export function useCategoriesPage() {
    const [params, setParams] = useSearchParams();

    const includeArchived = params.get('includeArchived') === 'true';

    const categories = useGetCategoriesQuery(includeArchived);

    const [editor, setEditor] = useState<{ category: Category | null } | null>(null);
    const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

    const archiving = useArchiveCategoryMutation();
    const removal = useDeleteCategoryMutation();

    const [notice, setNotice] = useState('');

    const mutation = confirmation?.action === 'archive' ? archiving : removal;

    function ask(next: Confirmation) {
        archiving.reset();
        removal.reset();
        setConfirmation(next);
    }

    async function confirmAction() {
        if (!confirmation || mutation.isPending) return;

        try {
            if (confirmation.action === 'archive')
                await archiving.mutateAsync(confirmation.category.id);
            else await removal.mutateAsync(confirmation.category.id);

            setNotice(
                confirmation.action === 'archive'
                    ? 'Категория архивирована. История операций сохранена.'
                    : 'Категория удалена.',
            );
            setConfirmation(null);
        } catch {
            return;
        }
    }

    return {
        params,
        setParams,
        includeArchived,
        categories,
        editor,
        setEditor,
        confirmation,
        setConfirmation,
        removal,
        notice,
        setNotice,
        mutation,
        ask,
        confirmAction,
    };
}
