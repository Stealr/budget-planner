import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import { useGetCategoriesQuery } from '../../../hooks/api/categories';
import { useInvalidateResources } from '../../../hooks/api/useResourceMutation';
import {
    useCreateTransactionMutation,
    useUpdateTransactionMutation,
} from '../../../hooks/api/transactions';
import { type Transaction } from '../../../types/transactions';
import { apiErrorDetail, apiErrorStatus } from '../../../utils/apiError';
import { amountSchema, amountToNumber, today } from '../../../utils/format';

const schema = z.object({
    source: z.enum(['CARD', 'CASH']),
    amount: amountSchema,
    type: z.enum(['INCOME', 'EXPENSE']),
    categoryId: z.string().regex(/^[1-9]\d*$/, 'Выберите категорию'),
    transactionDate: z.iso.date({ error: 'Выберите дату' }),
    description: z.string().trim().max(500, 'Максимум 500 символов'),
});

type Fields = z.input<typeof schema>;

export function useTransactionForm({
    transaction,
    onSaved,
}: {
    transaction: Transaction | null;
    onSaved: (transaction: Transaction) => void;
}) {
    const categories = useGetCategoriesQuery(true);
    const invalidate = useInvalidateResources();
    const creation = useCreateTransactionMutation();
    const updating = useUpdateTransactionMutation();

    const mutation = transaction ? updating : creation;

    const {
        register,
        control,
        handleSubmit,
        setValue,
        clearErrors,
        formState: { errors, isSubmitting },
    } = useForm<Fields>({
        resolver: zodResolver(schema),
        defaultValues: {
            source: transaction?.source ?? 'CARD',
            amount: transaction ? String(transaction.amount).replace('.', ',') : '',
            type: transaction?.type ?? 'EXPENSE',
            categoryId: transaction ? String(transaction.categoryId) : '',
            transactionDate: transaction?.transactionDate ?? today(),
            description: transaction?.description ?? '',
        },
    });

    const type = useWatch({ control, name: 'type' });
    const categoryId = useWatch({ control, name: 'categoryId' });

    const availableCategories =
        categories.data?.filter(
            (category) =>
                category.type === type &&
                (!category.archivedAt || category.id === transaction?.categoryId),
        ) ?? [];
    const selectedExists = availableCategories.some(
        (category) => String(category.id) === categoryId,
    );
    const busy = isSubmitting || mutation.isPending;

    async function submit(values: Fields) {
        if (!selectedExists) return;

        const body = {
            ...values,
            amount: amountToNumber(values.amount),
            categoryId: Number(values.categoryId),
        };

        try {
            const saved = transaction
                ? await updating.mutateAsync({ id: transaction.id, body })
                : await creation.mutateAsync(body);
            onSaved(saved);
        } catch (error) {
            const status = apiErrorStatus(error);

            if (status === 404 || status === 409) void invalidate(['Categories']);
        }
    }

    const categoryMissing =
        !transaction || apiErrorDetail(mutation.error).startsWith('Category not found:');

    return {
        categories,
        mutation,
        register,
        control,
        handleSubmit,
        setValue,
        clearErrors,
        errors,
        categoryId,
        availableCategories,
        selectedExists,
        busy,
        submit,
        categoryMissing,
    };
}
