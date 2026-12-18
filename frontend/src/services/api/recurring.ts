import type {
    Confirmation,
    Payment,
    PaymentInput,
    PaymentOccurrence,
    Reminder,
} from '../../types/recurring';
import { apiClient } from '../apiClient';

export async function getPayments(signal?: AbortSignal) {
    const { data } = await apiClient.get<Payment[]>('v1/recurring-payments', { signal });

    return data;
}

export async function getPaymentCalendar(month: string, signal?: AbortSignal) {
    const { data } = await apiClient.get<PaymentOccurrence[]>('v1/recurring-payments/calendar', {
        params: { month },
        signal,
    });
    return data;
}

export async function getReminders(signal?: AbortSignal) {
    const { data } = await apiClient.get<Reminder[]>('v1/recurring-payments/reminders', { signal });

    return data;
}

export async function savePayment({ id, body }: { id?: number; body: PaymentInput }) {
    const { data } = await apiClient.request<Payment>({
        url: `v1/recurring-payments${id ? '/' + id : ''}`,
        method: id ? 'PUT' : 'POST',
        data: body,
    });

    return data;
}

export async function deletePayment(id: number) {
    const { data } = await apiClient.delete<void>(`v1/recurring-payments/${id}`);

    return data;
}

export async function confirmPayment({
    paymentId,
    dueDate,
}: {
    paymentId: number;
    dueDate: string;
}) {
    const { data } = await apiClient.put<Confirmation>(
        `v1/recurring-payments/${paymentId}/occurrences/${dueDate}/confirm`,
        undefined,
    );

    return data;
}
