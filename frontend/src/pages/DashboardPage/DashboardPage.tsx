import { Alert, MenuItem, Stack, TextField, Typography } from '@mui/material';

import LimitWarningAlert from '../../components/LimitWarningAlert';
import MoneySummary from '../../components/MoneySummary';
import QueryFeedback from '../../components/QueryFeedback';
import DashboardCharts from './components/DashboardCharts';
import { useDashboardPage } from './hooks/useDashboardPage';

export default function DashboardPage() {
    const page = useDashboardPage();

    const data = page.query.data;

    return (
        <Stack spacing={3} sx={{ maxWidth: 1100, mx: 'auto' }}>
            <Typography component="h1" variant="h1">
                Дашборд
            </Typography>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                    type="date"
                    label="Начало периода"
                    value={page.filters.dateFrom}
                    onChange={(e) => page.change('dateFrom', e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                />
                <TextField
                    type="date"
                    label="Конец периода"
                    value={page.filters.dateTo}
                    onChange={(e) => page.change('dateTo', e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                />
                <TextField
                    select
                    label="Группировка"
                    value={page.filters.groupBy}
                    onChange={(e) => page.change('groupBy', e.target.value)}
                >
                    <MenuItem value="DAY">По дням</MenuItem>
                    <MenuItem value="WEEK">По неделям</MenuItem>
                </TextField>
            </Stack>

            {!page.valid && (
                <Alert severity="error">
                    Укажите корректные даты: начало периода не позже конца.
                </Alert>
            )}

            <QueryFeedback query={page.query} />

            {page.valid && data && (
                <>
                    <MoneySummary
                        values={[
                            ['Баланс на конец периода', data.balance],
                            ['В целях', data.reservedForGoals],
                            ['Доступно', data.availableBalance],
                        ]}
                    />
                    <MoneySummary
                        values={[
                            ['Доходы за период', data.income],
                            ['Расходы за период', data.expenses],
                            ['Баланс до периода', data.openingBalance],
                        ]}
                    />
                    {data.limitWarnings.length > 0 && (
                        <Typography color="text.secondary">
                            Предупреждения учитывают расходы за весь соответствующий календарный
                            месяц.
                        </Typography>
                    )}
                    {data.limitWarnings.map((w) => (
                        <LimitWarningAlert key={`${w.categoryId}-${w.month}`} warning={w} />
                    ))}
                    <DashboardCharts data={data} />
                </>
            )}
        </Stack>
    );
}
