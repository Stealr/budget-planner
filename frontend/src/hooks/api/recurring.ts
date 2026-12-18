import { useQuery } from '@tanstack/react-query';

import { useAuth } from '../../contexts/auth/useAuth';
import {
    confirmPayment,
    deletePayment,
    getPaymentCalendar,
    getPayments,
    getReminders,
    savePayment,
} from '../../services/api/recurring';
import { useResourceMutation } from './useResourceMutation';

export function usePayments() {
    const { session, generation } = useAuth();

    return useQuery({
        queryKey: ['Payments', generation],
        queryFn: ({ signal }) => getPayments(signal),
        enabled: !!session,
    });
}

export function usePaymentCalendar(month: string) {
    const { session, generation } = useAuth();

    return useQuery({
        queryKey: ['Payments', generation, 'calendar', month],
        queryFn: ({ signal }) => getPaymentCalendar(month, signal),
        enabled: !!session,
    });
}

export function useReminders() {
    const { session, generation } = useAuth();

    return useQuery({
        queryKey: ['Reminders', generation],
        queryFn: ({ signal }) => getReminders(signal),
        enabled: !!session,
        staleTime: 0,
        refetchInterval: 60_000,
    });
}

export function useSavePayment() {
    return useResourceMutation(savePayment, ['Payments', 'Reminders']);
}

export function useDeletePayment() {
    return useResourceMutation(deletePayment, ['Payments', 'Reminders']);
}

export function useConfirmPayment() {
    return useResourceMutation(confirmPayment, [
        'Payments',
        'Reminders',
        'Transactions',
        'Dashboard',
        'Limits',
    ]);
}
