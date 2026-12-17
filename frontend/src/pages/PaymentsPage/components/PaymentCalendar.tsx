import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { Box, Button, Card, CardContent, IconButton, Stack, Typography } from '@mui/material';
import dayjs, { type Dayjs } from 'dayjs';
import { useState } from 'react';

import QueryFeedback from '../../../components/QueryFeedback';
import { usePaymentCalendar } from '../../../hooks/api/recurring';
import type { PaymentOccurrence } from '../../../types/recurring';
import { formatDate, formatMoney } from '../../../utils/format';

const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const monthFormat = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' });

export default function PaymentCalendar() {
    const utcToday = new Date().toISOString().slice(0, 10);
    const [selected, setSelected] = useState(() => dayjs(utcToday));
    const month = selected.startOf('month');
    const query = usePaymentCalendar(month.format('YYYY-MM'));
    const byDate: Partial<Record<string, PaymentOccurrence[]>> = {};
    for (const payment of query.data ?? []) {
        (byDate[payment.dueDate] ??= []).push(payment);
    }
    const selectedDate = selected.format('YYYY-MM-DD');
    const offset = (month.day() + 6) % 7;

    return (
        <Card component="section" aria-label="Календарь платежей">
            <CardContent>
                <Stack spacing={2}>
                    <Typography component="h2" variant="h2">
                        Календарь платежей
                    </Typography>
                    <Stack
                        direction="row"
                        sx={{ alignItems: 'center', justifyContent: 'space-between' }}
                    >
                        <IconButton
                            aria-label="Предыдущий месяц"
                            onClick={() => setSelected(month.subtract(1, 'month'))}
                        >
                            <ChevronLeftIcon />
                        </IconButton>
                        <Typography aria-live="polite" sx={{ fontWeight: 700 }}>
                            {monthFormat.format(month.toDate())}
                        </Typography>
                        <IconButton
                            aria-label="Следующий месяц"
                            onClick={() => setSelected(month.add(1, 'month'))}
                        >
                            <ChevronRightIcon />
                        </IconButton>
                    </Stack>
                    <QueryFeedback query={query} label="Загрузка календаря" />
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                            gap: { xs: 0.25, sm: 0.5 },
                        }}
                    >
                        {weekdays.map((day) => (
                            <Typography
                                key={day}
                                variant="caption"
                                sx={{ textAlign: 'center', color: 'text.secondary' }}
                            >
                                {day}
                            </Typography>
                        ))}
                        {Array.from({ length: offset }, (_, i) => (
                            <Box key={`blank-${i}`} />
                        ))}
                        {Array.from({ length: month.daysInMonth() }, (_, i) => {
                            const day = month.date(i + 1);
                            const date = day.format('YYYY-MM-DD');
                            return (
                                <CalendarDay
                                    key={date}
                                    day={day}
                                    payments={byDate[date] ?? []}
                                    isToday={date === utcToday}
                                    isSelected={date === selectedDate}
                                    onSelect={() => setSelected(day)}
                                />
                            );
                        })}
                    </Box>
                    {query.data && (
                        <Stack spacing={1}>
                            <Typography component="h3" variant="h3">
                                Платежи на {formatDate(selectedDate)}
                            </Typography>
                            {byDate[selectedDate]?.map((payment) => (
                                <Stack
                                    key={payment.paymentId}
                                    direction={{ xs: 'column', sm: 'row' }}
                                    sx={{ justifyContent: 'space-between' }}
                                >
                                    <Typography sx={{ overflowWrap: 'anywhere' }}>
                                        {payment.name}
                                    </Typography>
                                    <Typography color="text.secondary">
                                        {payment.confirmed
                                            ? 'Подтверждён'
                                            : formatMoney(payment.amount)}
                                    </Typography>
                                </Stack>
                            )) ?? (
                                <Typography color="text.secondary">
                                    На этот день платежей нет.
                                </Typography>
                            )}
                        </Stack>
                    )}
                    <Typography variant="caption" color="text.secondary">
                        Плановые даты отражают текущие настройки. В коротком месяце платёж
                        переносится на последний день месяца.
                    </Typography>
                </Stack>
            </CardContent>
        </Card>
    );
}

function CalendarDay({
    day,
    payments,
    isToday,
    isSelected,
    onSelect,
}: {
    day: Dayjs;
    payments: PaymentOccurrence[];
    isToday: boolean;
    isSelected: boolean;
    onSelect: () => void;
}) {
    return (
        <Button
            variant={isSelected ? 'contained' : 'outlined'}
            onClick={onSelect}
            aria-pressed={isSelected}
            aria-current={isToday ? 'date' : undefined}
            aria-label={`${day.format('DD.MM.YYYY')}, платежей: ${payments.length}`}
            sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: { xs: 'center', sm: 'flex-start' },
                justifyContent: 'flex-start',
                minWidth: 0,
                minHeight: { xs: 46, sm: 84 },
                px: { xs: 0.25, sm: 1 },
                borderColor: isToday || payments.length ? 'primary.main' : 'divider',
                textAlign: 'left',
                textTransform: 'none',
            }}
        >
            <Typography
                component="span"
                variant="body2"
                sx={{ fontWeight: payments.length || isToday ? 700 : 400 }}
            >
                {day.date()}
            </Typography>
            {payments.length > 0 && (
                <>
                    <Typography
                        component="span"
                        variant="caption"
                        sx={{ display: { xs: 'block', sm: 'none' } }}
                    >
                        {payments.length}
                    </Typography>
                    <Typography
                        component="span"
                        variant="caption"
                        noWrap
                        sx={{ display: { xs: 'none', sm: 'block' }, maxWidth: '100%' }}
                    >
                        {payments[0].name}
                        {payments.length > 1 && ` +${payments.length - 1}`}
                    </Typography>
                </>
            )}
        </Button>
    );
}
