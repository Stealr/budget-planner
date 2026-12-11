import {
    Alert,
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    MenuItem,
    Stack,
    TextField,
} from '@mui/material';
import { Controller } from 'react-hook-form';

import { type Transaction } from '../../../types/transactions';
import { apiErrorMessage } from '../../../utils/apiError';
import { useTransactionForm } from '../hooks/useTransactionForm';

export default function TransactionDialog({
    transaction,
    onClose,
    onSaved,
}: {
    transaction: Transaction | null;
    onClose: () => void;
    onSaved: (transaction: Transaction) => void;
}) {
    const form = useTransactionForm({ transaction, onSaved });

    return (
        <Dialog
            open
            fullWidth
            maxWidth="xs"
            aria-labelledby="transaction-title"
            onClose={() => {
                if (!form.busy) onClose();
            }}
        >
            <Box component="form" noValidate onSubmit={form.handleSubmit(form.submit)}>
                <DialogTitle id="transaction-title">
                    {transaction ? 'Редактировать операцию' : 'Добавить операцию'}
                </DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ pt: 1 }}>
                        {form.categories.isError && (
                            <Alert
                                severity="error"
                                action={
                                    <Button onClick={() => void form.categories.refetch()}>
                                        Повторить
                                    </Button>
                                }
                            >
                                Не удалось загрузить категории.
                            </Alert>
                        )}
                        {form.categories.isSuccess && form.availableCategories.length === 0 && (
                            <Alert severity="info">
                                Нет активных категорий выбранного типа. Создайте категорию в разделе
                                «Категории».
                            </Alert>
                        )}
                        {form.mutation.isError && (
                            <Alert severity="error">
                                {apiErrorMessage(
                                    form.mutation.error,
                                    'Не удалось сохранить операцию. Попробуйте снова.',
                                    form.categoryMissing
                                        ? {
                                              404: 'Категория больше недоступна. Выберите другую категорию.',
                                          }
                                        : {},
                                )}
                            </Alert>
                        )}
                        <Controller
                            name="type"
                            control={form.control}
                            render={({ field }) => (
                                <TextField
                                    select
                                    {...field}
                                    id="transaction-type"
                                    label="Тип операции"
                                    disabled={form.busy}
                                    onChange={(event) => {
                                        field.onChange(event);
                                        form.setValue('categoryId', '');
                                        form.clearErrors('categoryId');
                                    }}
                                >
                                    <MenuItem value="EXPENSE">Расход</MenuItem>
                                    <MenuItem value="INCOME">Доход</MenuItem>
                                </TextField>
                            )}
                        />
                        <Controller
                            name="source"
                            control={form.control}
                            render={({ field }) => (
                                <TextField select {...field} label="Источник" disabled={form.busy}>
                                    <MenuItem value="CARD">Карта</MenuItem>
                                    <MenuItem value="CASH">Наличные</MenuItem>
                                </TextField>
                            )}
                        />
                        <TextField
                            id="transaction-amount"
                            label="Сумма, ₽"
                            autoFocus
                            disabled={form.busy}
                            {...form.register('amount')}
                            error={!!form.errors.amount}
                            helperText={form.errors.amount?.message}
                            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                        />
                        <Controller
                            name="categoryId"
                            control={form.control}
                            render={({ field: { ref, ...field } }) => (
                                <TextField
                                    select
                                    {...field}
                                    inputRef={ref}
                                    id="transaction-category"
                                    label="Категория"
                                    value={form.selectedExists ? field.value : ''}
                                    disabled={
                                        form.busy ||
                                        form.categories.isFetching ||
                                        !form.availableCategories.length
                                    }
                                    error={!!form.errors.categoryId}
                                    helperText={form.errors.categoryId?.message}
                                >
                                    {form.availableCategories.map(({ id, name, archivedAt }) => (
                                        <MenuItem
                                            key={id}
                                            value={String(id)}
                                            sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}
                                        >
                                            {name}
                                            {archivedAt ? ' (архив)' : ''}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            )}
                        />
                        {form.availableCategories.some(
                            (category) =>
                                category.archivedAt && String(category.id) === form.categoryId,
                        ) && (
                            <Alert severity="info">
                                Можно сохранить прежнюю архивную категорию или выбрать активную.
                            </Alert>
                        )}
                        <TextField
                            id="transaction-date"
                            label="Дата"
                            type="date"
                            disabled={form.busy}
                            {...form.register('transactionDate')}
                            error={!!form.errors.transactionDate}
                            helperText={form.errors.transactionDate?.message}
                            slotProps={{ inputLabel: { shrink: true } }}
                        />
                        <TextField
                            id="transaction-description"
                            label="Комментарий"
                            multiline
                            minRows={2}
                            disabled={form.busy}
                            {...form.register('description')}
                            error={!!form.errors.description}
                            helperText={form.errors.description?.message}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={onClose} disabled={form.busy}>
                        Отмена
                    </Button>
                    <Button
                        type="submit"
                        variant="contained"
                        disabled={form.busy || !form.selectedExists || form.categories.isFetching}
                    >
                        {form.busy ? 'Сохранение…' : 'Сохранить'}
                    </Button>
                </DialogActions>
            </Box>
        </Dialog>
    );
}
