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
    Typography,
} from '@mui/material';
import { Controller } from 'react-hook-form';

import type { MonthlyLimit } from '../../../types/limits';
import { apiErrorMessage } from '../../../utils/apiError';
import { formatMonth } from '../../../utils/month';
import { useMonthlyLimitForm } from '../hooks/useMonthlyLimitForm';

export default function MonthlyLimitDialog({
    month,
    limit,
    limits,
    onClose,
    onSaved,
}: {
    month: string;
    limit: MonthlyLimit | null;
    limits: MonthlyLimit[];
    onClose: () => void;
    onSaved: () => void;
}) {
    const form = useMonthlyLimitForm({ month, limit, onSaved });

    return (
        <Dialog
            open
            fullWidth
            maxWidth="xs"
            aria-labelledby="limit-title"
            onClose={() => {
                if (!form.busy) onClose();
            }}
        >
            <Box component="form" noValidate onSubmit={form.handleSubmit(form.submit)}>
                <DialogTitle id="limit-title">
                    {limit ? 'Изменить лимит' : 'Задать лимит'}
                </DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ pt: 1 }}>
                        <Typography>Месяц: {formatMonth(month)}</Typography>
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
                        {form.categories.isSuccess && !form.available.length && (
                            <Alert severity="info">
                                Нет активных категорий расходов. Добавьте категорию в разделе
                                «Категории».
                            </Alert>
                        )}
                        {form.saving.isError && (
                            <Alert severity="error">
                                {apiErrorMessage(
                                    form.saving.error,
                                    'Не удалось сохранить лимит. Попробуйте снова.',
                                    {
                                        404: 'Категория больше недоступна. Обновите список категорий.',
                                    },
                                )}
                            </Alert>
                        )}
                        {limit && form.categories.isSuccess && !form.selectedExists && (
                            <Alert severity="info">
                                Категория больше не доступна для настройки лимита. Существующий
                                лимит можно посмотреть и удалить.
                            </Alert>
                        )}
                        {!limit &&
                            limits.some((item) => String(item.categoryId) === form.categoryId) && (
                                <Alert severity="info">
                                    Лимит для этой категории уже задан. Сохранение заменит его
                                    сумму.
                                </Alert>
                            )}
                        <Controller
                            name="categoryId"
                            control={form.control}
                            render={({ field: { ref, ...field } }) => (
                                <TextField
                                    select
                                    {...field}
                                    inputRef={ref}
                                    id="limit-category"
                                    label="Категория расходов"
                                    value={form.selectedExists ? field.value : ''}
                                    disabled={
                                        form.busy ||
                                        !!limit ||
                                        form.categories.isFetching ||
                                        !form.available.length
                                    }
                                    error={!!form.errors.categoryId}
                                    helperText={form.errors.categoryId?.message}
                                >
                                    {form.available.map((category) => (
                                        <MenuItem
                                            key={category.id}
                                            value={String(category.id)}
                                            sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}
                                        >
                                            {category.name}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            )}
                        />
                        <TextField
                            id="limit-amount"
                            label="Лимит, ₽"
                            autoFocus
                            disabled={form.busy}
                            {...form.register('amount')}
                            error={!!form.errors.amount}
                            helperText={form.errors.amount?.message}
                            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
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
