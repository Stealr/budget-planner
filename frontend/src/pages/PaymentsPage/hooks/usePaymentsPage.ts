import { useState } from 'react';

import { useDeletePayment, usePayments } from '../../../hooks/api/recurring';
import type { Payment } from '../../../types/recurring';

export function usePaymentsPage() {
    const query = usePayments();
    const removal = useDeletePayment();

    const [editor, setEditor] = useState<{ payment: Payment | null } | null>(null);
    const [deleting, setDeleting] = useState<Payment | null>(null);

    async function remove() {
        if (!deleting || removal.isPending) return;

        try {
            await removal.mutateAsync(deleting.id);
            setDeleting(null);
        } catch {
            return;
        }
    }

    function askDelete(payment: Payment) {
        removal.reset();
        setDeleting(payment);
    }

    return { query, removal, editor, setEditor, deleting, setDeleting, remove, askDelete };
}
