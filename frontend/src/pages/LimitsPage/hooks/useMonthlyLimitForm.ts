import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import { useGetCategoriesQuery } from '../../../hooks/api/categories';
import { useInvalidateResources } from '../../../hooks/api/useResourceMutation';
import { useSetMonthlyLimitMutation } from '../../../hooks/api/limits';
import { apiErrorStatus } from '../../../utils/apiError';
import { amountSchema, amountToNumber } from '../../../utils/format';
import type { MonthlyLimit } from '../../../types/limits';

const schema = z.object({
    categoryId: z.string().regex(/^[1-9]\d*$/, 'Выберите категорию расходов'),
    amount: amountSchema,
});

type Fields = z.input<typeof schema>;

export function useMonthlyLimitForm({
    month,
    limit,
    onSaved,
}: {
    month: string;
    limit: MonthlyLimit | null;
    onSaved: () => void;
}) {
    const categories = useGetCategoriesQuery(true);
    const saving = useSetMonthlyLimitMutation();
    const invalidate = useInvalidateResources();

    const {
        control,
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<Fields>({
        resolver: zodResolver(schema),
        defaultValues: {
            categoryId: limit ? String(limit.categoryId) : '',
            amount: limit ? String(limit.limitAmount).replace('.', ',') : '',
        },
    });

    const categoryId = useWatch({ control, name: 'categoryId' });

    const available =
        categories.data?.filter(
            (category) => category.type === 'EXPENSE' && !category.archivedAt,
        ) ?? [];
    const selectedExists = available.some((category) => String(category.id) === categoryId);
    const busy = saving.isPending || isSubmitting;

    async function submit(values: Fields) {
        if (!selectedExists) return;

        try {
            await saving.mutateAsync({
                month,
                categoryId: Number(values.categoryId),
                amount: amountToNumber(values.amount),
            });
            onSaved();
        } catch (error) {
            const status = apiErrorStatus(error);

            if (status === 404 || status === 409) void invalidate(['Categories', 'Limits']);
        }
    }

    return {
        categories,
        saving,
        control,
        register,
        handleSubmit,
        errors,
        categoryId,
        available,
        selectedExists,
        busy,
        submit,
    };
}
