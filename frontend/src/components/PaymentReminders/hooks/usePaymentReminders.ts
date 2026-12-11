import { useState } from 'react';

import { useConfirmPayment, useReminders } from '../../../hooks/api/recurring';
import type { LimitWarning } from '../../../types/limits';
import type { Reminder } from '../../../types/recurring';

export function usePaymentReminders() {
    const query = useReminders();
    const confirmation = useConfirmPayment();

    const [selected, setSelected] = useState<Reminder | null>(null);
    const [notice, setNotice] = useState('');
    const [warning, setWarning] = useState<LimitWarning | null>(null);

    function select(reminder: Reminder) {
        confirmation.reset();
        setSelected(reminder);
    }

    async function confirm() {
        if (!selected || confirmation.isPending) return;

        try {
            const result = await confirmation.mutateAsync(selected);
            setSelected(null);
            setWarning(result.limitWarning ?? null);
            setNotice(
                result.transactionId === null
                    ? 'Платёж уже подтверждён, связанная операция удалена.'
                    : 'Платёж подтверждён. Расход учтён.',
            );
        } catch {
            return;
        }
    }

    return { query, confirmation, selected, setSelected, notice, warning, select, confirm };
}
