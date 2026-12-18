import { Alert, Button, Stack, Typography } from '@mui/material';

import { apiErrorMessage } from '../../utils/apiError';
import { formatDate, formatMoney } from '../../utils/format';
import ConfirmActionDialog from '../ConfirmActionDialog';
import LimitWarningAlert from '../LimitWarningAlert';
import { usePaymentReminders } from './hooks/usePaymentReminders';

export default function PaymentReminders() {
    const page = usePaymentReminders();

    return (
        <Stack spacing={1} sx={{ mb: 2 }}>
            {page.query.isError && (
                <Alert
                    severity="warning"
                    action={<Button onClick={() => void page.query.refetch()}>Повторить</Button>}
                >
                    Не удалось проверить напоминания о платежах.
                </Alert>
            )}

            {page.query.data?.map((r) => (
                <Alert
                    key={`${r.paymentId}-${r.dueDate}`}
                    severity="info"
                    action={<Button onClick={() => page.select(r)}>Подтвердить</Button>}
                >
                    <Typography sx={{ overflowWrap: 'anywhere' }}>
                        {r.name}: {formatMoney(r.amount)}, срок {formatDate(r.dueDate)}
                    </Typography>
                </Alert>
            ))}

            {page.notice && <Alert severity="success">{page.notice}</Alert>}
            {page.warning && <LimitWarningAlert warning={page.warning} />}

            {page.selected && (
                <ConfirmActionDialog
                    title="Подтвердить платёж?"
                    description={`${page.selected.name}, ${formatMoney(page.selected.amount)}. Будет создан расход датой подтверждения.`}
                    label="Создать расход"
                    busy={page.confirmation.isPending}
                    error={
                        page.confirmation.isError
                            ? apiErrorMessage(
                                  page.confirmation.error,
                                  'Не удалось подтвердить платёж.',
                              )
                            : undefined
                    }
                    onClose={() => page.setSelected(null)}
                    onConfirm={() => void page.confirm()}
                />
            )}
        </Stack>
    );
}
