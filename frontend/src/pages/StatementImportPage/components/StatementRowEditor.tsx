import {
    Alert,
    Card,
    CardContent,
    Checkbox,
    FormControlLabel,
    MenuItem,
    Stack,
    TextField,
    Typography,
} from '@mui/material';

import type { Category } from '../../../types/categories';
import { importErrors, validateRow, type RowDraft } from '../hooks/validation';

export default function StatementRowEditor({
    row,
    categories,
    busy,
    onChange,
}: {
    row: RowDraft;
    categories: Category[];
    busy: boolean;
    onChange: (patch: Partial<RowDraft>) => void;
}) {
    const errors = validateRow(row, categories);

    return (
        <Card component="article" aria-label={`Строка ${row.id}`}>
            <CardContent>
                <Stack spacing={2}>
                    <FormControlLabel
                        label={`Импортировать строку ${row.id}`}
                        control={
                            <Checkbox
                                checked={row.selected}
                                disabled={busy}
                                onChange={(_, checked) => onChange({ selected: checked })}
                            />
                        }
                    />
                    {row.bankCategory && (
                        <Typography>Категория банка: {row.bankCategory}</Typography>
                    )}
                    {row.errors.length > 0 && (
                        <Typography color="text.secondary">
                            При распознавании:{' '}
                            {row.errors
                                .map((e) => importErrors[e] ?? 'Проверьте данные операции')
                                .join('. ')}
                        </Typography>
                    )}
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        <TextField
                            type="date"
                            label="Дата операции"
                            value={row.date}
                            onChange={(e) => onChange({ date: e.target.value })}
                            disabled={busy}
                            slotProps={{ inputLabel: { shrink: true } }}
                        />
                        <TextField
                            label="Сумма операции, ₽"
                            value={row.amount}
                            onChange={(e) => onChange({ amount: e.target.value })}
                            disabled={busy}
                            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                        />
                        <TextField
                            select
                            label="Тип операции"
                            value={row.type}
                            onChange={(e) =>
                                onChange({
                                    type: e.target.value as RowDraft['type'],
                                    categoryId: '',
                                })
                            }
                            disabled={busy}
                        >
                            <MenuItem value="">Выберите тип</MenuItem>
                            <MenuItem value="INCOME">Доход</MenuItem>
                            <MenuItem value="EXPENSE">Расход</MenuItem>
                        </TextField>
                    </Stack>
                    <TextField
                        label="Описание операции"
                        value={row.description}
                        onChange={(e) => onChange({ description: e.target.value })}
                        disabled={busy}
                        multiline
                    />
                    <TextField
                        select
                        label="Категория операции"
                        value={
                            categories.some(
                                (c) => String(c.id) === row.categoryId && c.type === row.type,
                            )
                                ? row.categoryId
                                : ''
                        }
                        onChange={(e) => onChange({ categoryId: e.target.value })}
                        disabled={busy}
                    >
                        <MenuItem value="">Выберите категорию</MenuItem>
                        {categories
                            .filter((c) => !c.archivedAt && c.type === row.type)
                            .map((c) => (
                                <MenuItem key={c.id} value={String(c.id)}>
                                    {c.name}
                                </MenuItem>
                            ))}
                    </TextField>
                    <Typography>
                        Источник: карта. Переводы между своими счетами исключите из импорта.
                    </Typography>
                    {row.possibleDuplicate && (
                        <Alert severity="warning">
                            Возможный дубль. Сравните с историей перед сохранением.
                        </Alert>
                    )}
                    {row.possibleDuplicate && (
                        <FormControlLabel
                            label="Подтверждаю сохранение возможного дубля"
                            control={
                                <Checkbox
                                    checked={row.acceptDuplicate}
                                    onChange={(_, checked) =>
                                        onChange({ acceptDuplicate: checked })
                                    }
                                    disabled={busy}
                                />
                            }
                        />
                    )}
                    {row.selected && errors.length > 0 && (
                        <Alert severity="error">{errors.join('. ')}</Alert>
                    )}
                </Stack>
            </CardContent>
        </Card>
    );
}
