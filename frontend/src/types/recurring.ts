import type { LimitWarning } from './limits';
import type { TransactionSource } from './transactions';

export type PaymentInput = {
    name: string;
    amount: number;
    categoryId: number;
    dayOfMonth: number;
    remindersEnabled: boolean;
    source: TransactionSource;
};
export type Payment = PaymentInput & { id: number; categoryName: string };
export type PaymentOccurrence = {
    paymentId: number;
    name: string;
    amount: number;
    dueDate: string;
    confirmed: boolean;
};
export type Reminder = {
    paymentId: number;
    name: string;
    amount: number;
    categoryId: number;
    categoryName: string;
    source: TransactionSource;
    dueDate: string;
};
export type Confirmation = {
    paymentId: number;
    dueDate: string;
    transactionId: number | null;
    limitWarning?: LimitWarning;
};
