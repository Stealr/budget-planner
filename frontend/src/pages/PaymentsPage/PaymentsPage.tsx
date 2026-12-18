import { Alert, Button, Card, CardContent, Stack, Typography } from '@mui/material';

import ConfirmActionDialog from '../../components/ConfirmActionDialog';
import QueryFeedback from '../../components/QueryFeedback';
import { sourceLabels } from '../../types/transactions';
import { apiErrorMessage } from '../../utils/apiError';
import { formatMoney } from '../../utils/format';
import PaymentDialog from './components/PaymentDialog';
import PaymentCalendar from './components/PaymentCalendar';
import { usePaymentsPage } from './hooks/usePaymentsPage';

export default function PaymentsPage() {
    const page = usePaymentsPage();

    return (
        <Stack spacing={3} sx={{ maxWidth: 1000, mx: 'auto' }}>
            <Typography component="h1" variant="h1">
                Регулярные платежи
            </Typography>
            <Button variant="contained" onClick={() => page.setEditor({ payment: null })}>
                Добавить платёж
            </Button>
            <Typography color="text.secondary">
                Напоминания появляются за три дня до срока и в день платежа. Даты считаются в UTC.
            </Typography>

            <PaymentCalendar />
            <QueryFeedback query={page.query} />

            {page.query.data?.length === 0 && (
                <Alert severity="info">Регулярных платежей пока нет.</Alert>
            )}

            {page.query.data?.map((p) => (
                <Card key={p.id} component="article" aria-label={`Платёж ${p.name}`}>
                    <CardContent>
                        <Stack spacing={2}>
                            <Typography
                                component="h2"
                                variant="h2"
                                sx={{ overflowWrap: 'anywhere' }}
                            >
                                {p.name}
                            </Typography>
                            <Typography>
                                {formatMoney(p.amount)}, {p.categoryName}, {sourceLabels[p.source]}
                            </Typography>
                            <Typography>
                                День месяца: {p.dayOfMonth}. Напоминания:{' '}
                                {p.remindersEnabled ? 'включены' : 'выключены'}.
                            </Typography>
                            <Stack direction="row" spacing={1}>
                                <Button onClick={() => page.setEditor({ payment: p })}>
                                    Изменить {p.name}
                                </Button>
                                <Button color="error" onClick={() => page.askDelete(p)}>
                                    Удалить {p.name}
                                </Button>
                            </Stack>
                        </Stack>
                    </CardContent>
                </Card>
            ))}

            {page.editor && (
                <PaymentDialog
                    payment={page.editor.payment}
                    onSaved={() => page.setEditor(null)}
                    onClose={() => page.setEditor(null)}
                />
            )}

            {page.deleting && (
                <ConfirmActionDialog
                    title="Удалить регулярный платёж?"
                    description="Настройка будет удалена. Проведённые операции сохранятся."
                    label="Удалить"
                    destructive
                    busy={page.removal.isPending}
                    error={
                        page.removal.isError
                            ? apiErrorMessage(page.removal.error, 'Не удалось удалить платёж.')
                            : undefined
                    }
                    onClose={() => page.setDeleting(null)}
                    onConfirm={() => void page.remove()}
                />
            )}
        </Stack>
    );
}
