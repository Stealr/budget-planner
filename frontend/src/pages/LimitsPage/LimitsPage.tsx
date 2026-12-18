import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    LinearProgress,
    Stack,
    TextField,
    Typography,
} from '@mui/material';

import ConfirmActionDialog from '../../components/ConfirmActionDialog';
import { apiErrorMessage } from '../../utils/apiError';
import { formatMoney } from '../../utils/format';
import { formatMonth, formatPercent, limitProgress } from '../../utils/month';
import MonthlyLimitDialog from './components/MonthlyLimitDialog';
import { useLimitsPage } from './hooks/useLimitsPage';

export default function LimitsPage() {
    const page = useLimitsPage();

    const { editor } = page;

    return (
        <Stack spacing={3} sx={{ maxWidth: 960, mx: 'auto' }}>
            <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                sx={{ justifyContent: 'space-between' }}
            >
                <Typography component="h1" variant="h1">
                    Лимиты
                </Typography>
                <Button
                    variant="contained"
                    disabled={!page.validMonth || page.limits.isFetching || page.limits.isError}
                    onClick={() => page.openEditor(null)}
                >
                    Задать лимит
                </Button>
            </Stack>

            <TextField
                id="limits-month"
                label="Месяц"
                type="month"
                value={page.validMonth ? page.month : ''}
                error={!page.validMonth}
                helperText={
                    !page.validMonth ? 'Укажите корректный месяц, год от 0001 до 9999' : undefined
                }
                slotProps={{
                    inputLabel: { shrink: true },
                    htmlInput: { min: '0001-01', max: '9999-12' },
                }}
                onChange={(event) => {
                    const next = new URLSearchParams(page.params);
                    next.set('month', event.target.value);
                    page.setParams(next);
                }}
                sx={{ maxWidth: { sm: 280 } }}
            />

            {page.notice && (
                <Alert
                    severity="success"
                    closeText="Закрыть"
                    sx={{ overflowWrap: 'anywhere' }}
                    onClose={() => page.setNotice('')}
                >
                    {page.notice}
                </Alert>
            )}

            {!page.validMonth && (
                <Alert severity="error">
                    В адресе указан некорректный месяц. Выберите месяц для просмотра лимитов.
                </Alert>
            )}

            {page.validMonth && page.limits.isFetching && (
                <CircularProgress size={24} aria-label="Загрузка лимитов" />
            )}

            {page.validMonth && page.limits.isError && (
                <Alert
                    severity="error"
                    action={<Button onClick={() => void page.limits.refetch()}>Повторить</Button>}
                >
                    {apiErrorMessage(page.limits.error, 'Не удалось загрузить лимиты.')}
                </Alert>
            )}

            {page.categories.isError && (
                <Alert
                    severity="error"
                    action={
                        <Button onClick={() => void page.categories.refetch()}>
                            Повторить категории
                        </Button>
                    }
                >
                    Не удалось загрузить категории. Лимиты доступны для просмотра и удаления.
                </Alert>
            )}

            {page.validMonth && page.limits.data && (
                <Stack spacing={2} aria-busy={page.limits.isFetching}>
                    {!page.limits.data.length && (
                        <Card>
                            <CardContent>На выбранный месяц лимиты пока не заданы.</CardContent>
                        </Card>
                    )}
                    {page.limits.data.map((limit) => {
                        const category = page.categories.data?.find(
                            (item) => item.id === limit.categoryId,
                        );
                        const progress = limitProgress(limit);
                        const color =
                            progress.level === 'EXCEEDED'
                                ? 'error'
                                : progress.level === 'NEAR_LIMIT'
                                  ? 'warning'
                                  : 'primary';
                        const editable = category?.type === 'EXPENSE' && !category.archivedAt;

                        return (
                            <Card
                                key={limit.categoryId}
                                component="article"
                                aria-label={`Лимит ${limit.categoryName}`}
                            >
                                <CardContent>
                                    <Stack spacing={2}>
                                        <Stack
                                            direction="row"
                                            spacing={1}
                                            sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                                        >
                                            <Typography
                                                component="h2"
                                                variant="h2"
                                                sx={{ overflowWrap: 'anywhere' }}
                                            >
                                                {limit.categoryName}
                                            </Typography>
                                            {category?.archivedAt && (
                                                <Chip size="small" label="Категория в архиве" />
                                            )}
                                        </Stack>
                                        <Typography>
                                            Потрачено {formatMoney(limit.spentAmount)} из{' '}
                                            {formatMoney(limit.limitAmount)}
                                        </Typography>
                                        <LinearProgress
                                            variant="determinate"
                                            value={Math.min(100, Math.max(0, progress.percent))}
                                            color={color}
                                            aria-label={`Расходы по категории ${limit.categoryName}`}
                                            aria-valuetext={`${formatPercent(progress.percent)} лимита`}
                                        />
                                        <Stack
                                            direction={{ xs: 'column', sm: 'row' }}
                                            spacing={1}
                                            sx={{ justifyContent: 'space-between' }}
                                        >
                                            <Typography>
                                                {formatPercent(progress.percent)} ·{' '}
                                                {progress.remaining < 0
                                                    ? `Превышение: ${formatMoney(-progress.remaining)}`
                                                    : `Осталось: ${formatMoney(progress.remaining)}`}
                                            </Typography>
                                            <Typography
                                                color={
                                                    color === 'primary'
                                                        ? 'text.secondary'
                                                        : `${color}.main`
                                                }
                                            >
                                                {progress.level === 'EXCEEDED'
                                                    ? 'Лимит превышен'
                                                    : progress.level === 'NEAR_LIMIT'
                                                      ? 'Достигнут порог 80%'
                                                      : 'В пределах лимита'}
                                            </Typography>
                                        </Stack>
                                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                            {editable && (
                                                <Button
                                                    variant="outlined"
                                                    disabled={
                                                        page.limits.isFetching ||
                                                        page.categories.isFetching ||
                                                        page.categories.isError
                                                    }
                                                    onClick={() => page.openEditor(limit)}
                                                    aria-label={`Изменить лимит ${limit.categoryName}`}
                                                >
                                                    Изменить
                                                </Button>
                                            )}
                                            <Button
                                                color="error"
                                                disabled={page.limits.isFetching}
                                                aria-label={`Удалить лимит ${limit.categoryName}`}
                                                onClick={() => {
                                                    page.removal.reset();
                                                    page.setDeleting(limit);
                                                }}
                                            >
                                                Удалить
                                            </Button>
                                        </Box>
                                    </Stack>
                                </CardContent>
                            </Card>
                        );
                    })}
                </Stack>
            )}

            {editor && (
                <MonthlyLimitDialog
                    {...editor}
                    onClose={() => page.setEditor(null)}
                    onSaved={() => {
                        page.setNotice(`Лимит сохранён за ${formatMonth(editor.month)}.`);
                        page.setEditor(null);
                    }}
                />
            )}

            {page.deleting && (
                <ConfirmActionDialog
                    title="Удалить лимит?"
                    label="Удалить"
                    destructive
                    busy={page.removal.isPending}
                    description={`«${page.deleting.categoryName}», ${formatMonth(page.deleting.month)}, ${formatMoney(page.deleting.limitAmount)}. Операции и история расходов сохранятся.`}
                    error={
                        page.removal.isError
                            ? apiErrorMessage(
                                  page.removal.error,
                                  'Не удалось удалить лимит. Попробуйте снова.',
                              )
                            : undefined
                    }
                    onClose={() => page.setDeleting(null)}
                    onConfirm={() => void page.confirmDelete()}
                />
            )}
        </Stack>
    );
}
