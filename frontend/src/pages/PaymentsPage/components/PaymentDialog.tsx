import {
    Alert,
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControlLabel,
    MenuItem,
    Stack,
    Switch,
    TextField,
} from '@mui/material';
import { Controller } from 'react-hook-form';

import QueryFeedback from '../../../components/QueryFeedback';
import type { Payment } from '../../../types/recurring';
import { apiErrorMessage } from '../../../utils/apiError';
import { usePaymentForm } from '../hooks/usePaymentForm';

export default function PaymentDialog({
    payment,
    onSaved,
    onClose,
}: {
    payment: Payment | null;
    onSaved: () => void;
    onClose: () => void;
}) {
    const page = usePaymentForm(payment, onSaved);

    return (
        <Dialog
            open
            fullWidth
            maxWidth="xs"
            aria-labelledby="payment-title"
            onClose={() => {
                if (!page.saving.isPending) onClose();
            }}
        >
            <Box component="form" noValidate onSubmit={page.form.handleSubmit(page.submit)}>
                <DialogTitle id="payment-title">
                    {payment ? 'Изменить платёж' : 'Новый регулярный платёж'}
                </DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ pt: 1 }}>
                        <QueryFeedback query={page.categories} />
                        <TextField
                            label="Название платежа"
                            {...page.form.register('name')}
                            error={!!page.form.formState.errors.name}
                            helperText={page.form.formState.errors.name?.message}
                            disabled={page.saving.isPending}
                        />
                        <TextField
                            label="Сумма платежа, ₽"
                            {...page.form.register('amount')}
                            error={!!page.form.formState.errors.amount}
                            helperText={page.form.formState.errors.amount?.message}
                            disabled={page.saving.isPending}
                        />
                        <Controller
                            name="categoryId"
                            control={page.form.control}
                            render={({ field }) => (
                                <TextField
                                    select
                                    {...field}
                                    label="Категория платежа"
                                    disabled={page.saving.isPending}
                                    error={!!page.form.formState.errors.categoryId}
                                    helperText={page.form.formState.errors.categoryId?.message}
                                >
                                    <MenuItem value="">Выберите категорию</MenuItem>
                                    {payment &&
                                        !page.available.some(
                                            (c) => c.id === payment.categoryId,
                                        ) && (
                                            <MenuItem value={String(payment.categoryId)} disabled>
                                                {payment.categoryName} (недоступна)
                                            </MenuItem>
                                        )}
                                    {page.available.map((c) => (
                                        <MenuItem key={c.id} value={String(c.id)}>
                                            {c.name}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            )}
                        />
                        <TextField
                            label="День месяца"
                            {...page.form.register('dayOfMonth')}
                            error={!!page.form.formState.errors.dayOfMonth}
                            helperText={
                                page.form.formState.errors.dayOfMonth?.message ??
                                'В коротком месяце — последний день'
                            }
                            disabled={page.saving.isPending}
                        />
                        <Controller
                            name="source"
                            control={page.form.control}
                            render={({ field }) => (
                                <TextField
                                    select
                                    {...field}
                                    label="Источник платежа"
                                    disabled={page.saving.isPending}
                                >
                                    <MenuItem value="CARD">Карта</MenuItem>
                                    <MenuItem value="CASH">Наличные</MenuItem>
                                </TextField>
                            )}
                        />
                        <Controller
                            name="remindersEnabled"
                            control={page.form.control}
                            render={({ field }) => (
                                <FormControlLabel
                                    label="Напоминать о платеже"
                                    control={
                                        <Switch
                                            checked={field.value}
                                            onChange={(_, checked) => field.onChange(checked)}
                                            disabled={page.saving.isPending}
                                        />
                                    }
                                />
                            )}
                        />
                        {page.saving.isError && (
                            <Alert severity="error">
                                {apiErrorMessage(page.saving.error, 'Не удалось сохранить платёж.')}
                            </Alert>
                        )}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button disabled={page.saving.isPending} onClick={onClose}>
                        Отмена
                    </Button>
                    <Button type="submit" disabled={page.form.formState.isSubmitting}>
                        Сохранить
                    </Button>
                </DialogActions>
            </Box>
        </Dialog>
    );
}
