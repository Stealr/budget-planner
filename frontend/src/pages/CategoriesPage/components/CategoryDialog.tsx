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

import { type Category } from '../../../types/categories';
import { apiErrorMessage } from '../../../utils/apiError';
import { useCategoryForm } from '../hooks/useCategoryForm';

export default function CategoryDialog({
    category,
    onClose,
    onSaved,
}: {
    category: Category | null;
    onClose: () => void;
    onSaved: () => void;
}) {
    const form = useCategoryForm({
        category,
        onSaved,
    });

    return (
        <Dialog
            open
            fullWidth
            maxWidth="xs"
            aria-labelledby="category-title"
            onClose={() => {
                if (!form.busy) onClose();
            }}
        >
            <Box component="form" noValidate onSubmit={form.handleSubmit(form.submit)}>
                <DialogTitle id="category-title">
                    {category ? 'Изменить категорию' : 'Создать категорию'}
                </DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ pt: 1 }}>
                        {form.mutation.isError && (
                            <Alert severity="error">
                                {apiErrorMessage(
                                    form.mutation.error,
                                    'Не удалось сохранить категорию. Попробуйте снова.',
                                )}
                            </Alert>
                        )}
                        <TextField
                            id="category-name"
                            label="Название"
                            autoFocus
                            disabled={form.busy}
                            {...form.register('name')}
                            error={!!form.errors.name}
                            helperText={form.errors.name?.message}
                            slotProps={{ htmlInput: { maxLength: 100 } }}
                        />
                        <Controller
                            name="type"
                            control={form.control}
                            render={({ field }) => (
                                <TextField
                                    select
                                    {...field}
                                    id="category-type"
                                    label="Тип категории"
                                    disabled={form.busy}
                                >
                                    <MenuItem value="EXPENSE">Расход</MenuItem>
                                    <MenuItem value="INCOME">Доход</MenuItem>
                                </TextField>
                            )}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={onClose} disabled={form.busy}>
                        Отмена
                    </Button>
                    <Button type="submit" variant="contained" disabled={form.busy}>
                        {form.busy ? 'Сохранение…' : 'Сохранить'}
                    </Button>
                </DialogActions>
            </Box>
        </Dialog>
    );
}
