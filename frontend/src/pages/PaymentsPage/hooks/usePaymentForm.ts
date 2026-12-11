import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { useGetCategoriesQuery } from '../../../hooks/api/categories';
import { useSavePayment } from '../../../hooks/api/recurring';
import type { Payment } from '../../../types/recurring';
import { amountSchema, amountToNumber } from '../../../utils/format';

const schema = z.object({
    name: z.string().trim().min(1, 'Введите название').max(120),
    amount: amountSchema,
    categoryId: z.string().regex(/^[1-9]\d*$/, 'Выберите категорию'),
    dayOfMonth: z.string().regex(/^(?:[1-9]|[12]\d|3[01])$/, 'День от 1 до 31'),
    source: z.enum(['CARD', 'CASH']),
    remindersEnabled: z.boolean(),
});

export function usePaymentForm(payment: Payment | null, onSaved: () => void) {
    const categories = useGetCategoriesQuery();
    const saving = useSavePayment();

    const form = useForm<z.input<typeof schema>>({
        resolver: zodResolver(schema),
        defaultValues: {
            name: payment?.name ?? '',
            amount: payment ? String(payment.amount) : '',
            categoryId: payment ? String(payment.categoryId) : '',
            dayOfMonth: payment ? String(payment.dayOfMonth) : '1',
            source: payment?.source ?? 'CARD',
            remindersEnabled: payment?.remindersEnabled ?? true,
        },
    });

    const available = categories.data?.filter((c) => c.type === 'EXPENSE' && !c.archivedAt) ?? [];

    async function submit(values: z.input<typeof schema>) {
        if (!available.some((c) => c.id === Number(values.categoryId))) {
            form.setError('categoryId', { message: 'Выберите активную категорию расходов' });

            return;
        }

        try {
            await saving.mutateAsync({
                id: payment?.id,
                body: {
                    ...values,
                    amount: amountToNumber(values.amount),
                    categoryId: Number(values.categoryId),
                    dayOfMonth: Number(values.dayOfMonth),
                },
            });
            onSaved();
        } catch {
            return;
        }
    }

    return { form, categories, available, saving, submit };
}
