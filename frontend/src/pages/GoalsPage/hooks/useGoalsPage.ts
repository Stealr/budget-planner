import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { useContributeGoal, useCreateGoal, useGoals } from '../../../hooks/api/goals';
import type { Contribution, Goal } from '../../../types/goals';
import { apiErrorMessage } from '../../../utils/apiError';
import { amountSchema, amountToNumber } from '../../../utils/format';

const schema = z.object({
    name: z.string().trim().min(1, 'Введите название').max(120),
    amount: amountSchema,
    dueDate: z.iso.date({ error: 'Укажите дату' }),
});

export function useGoalsPage() {
    const query = useGoals();
    const creation = useCreateGoal();
    const contribution = useContributeGoal();

    const form = useForm<z.input<typeof schema>>({
        resolver: zodResolver(schema),
        defaultValues: { name: '', amount: '', dueDate: '' },
    });

    const [selected, setSelected] = useState<Goal | null>(null);
    const [amount, setAmount] = useState('');
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState<Contribution | null>(null);
    const [notice, setNotice] = useState('');

    async function create(values: z.input<typeof schema>) {
        try {
            await creation.mutateAsync({
                name: values.name,
                targetAmount: amountToNumber(values.amount),
                dueDate: values.dueDate,
            });

            form.reset();
            setNotice('Цель создана.');
        } catch {
            return;
        }
    }

    function open(goal: Goal) {
        setSelected(goal);
        setAmount('');
        setError('');
        contribution.reset();
    }

    async function contribute() {
        if (!selected || contribution.isPending) return;

        const parsed = amountSchema.safeParse(amount);

        if (!parsed.success) {
            setError(parsed.error.issues[0].message);

            return;
        }

        const value = amountToNumber(parsed.data);
        const body =
            attempt && attempt.goalId === selected.id && attempt.amount === value
                ? attempt
                : { goalId: selected.id, amount: value, requestId: crypto.randomUUID() };

        setAttempt(body);
        setError('');

        try {
            await contribution.mutateAsync(body);

            setSelected(null);
            setAttempt(null);
            setNotice('Цель пополнена. Доступный баланс обновлён.');
        } catch (e) {
            setError(apiErrorMessage(e, 'Не удалось пополнить цель. Повторите с той же суммой.'));
        }
    }

    return {
        query,
        creation,
        form,
        selected,
        setSelected,
        amount,
        setAmount,
        error,
        notice,
        open,
        contribute,
        contribution,
        create,
    };
}
