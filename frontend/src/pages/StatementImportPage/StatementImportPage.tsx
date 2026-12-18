import { Alert, Button, Stack, Typography } from '@mui/material';
import { Link } from 'react-router';

import ConfirmActionDialog from '../../components/ConfirmActionDialog';
import QueryFeedback from '../../components/QueryFeedback';
import { formatMoney } from '../../utils/format';
import StatementRowEditor from './components/StatementRowEditor';
import { useStatementImport } from './hooks/useStatementImport';

export default function StatementImportPage() {
    const page = useStatementImport();

    return (
        <Stack spacing={3} sx={{ maxWidth: 1000, mx: 'auto' }}>
            <Typography component="h1" variant="h1">
                Импорт выписки
            </Typography>
            <Alert severity="info">
                Поддерживаются текстовые PDF Сбербанк Онлайн до 10 МБ: выписка по платёжному счёту
                за период и «Справка по операции». Сканы и PDF с паролем не поддерживаются.
            </Alert>
            <Typography color="text.secondary">
                Проверьте категории, переводы и возвраты перед сохранением. Переводы между своими
                счетами исключите из импорта, чтобы не учитывать их как доход или расход.
            </Typography>
            <Button component="label" variant="contained" disabled={page.busy}>
                Загрузить PDF
                <input
                    type="file"
                    accept="application/pdf,.pdf"
                    aria-label="PDF выписки"
                    hidden
                    disabled={page.busy}
                    onChange={(e) => {
                        void page.load(e.target.files?.[0]);
                        e.target.value = '';
                    }}
                />
            </Button>

            {!page.preview && page.previousBatch && (
                <Button disabled={page.busy} onClick={() => void page.loadPrevious()}>
                    Восстановить предпросмотр
                </Button>
            )}

            {page.busy && <Typography role="status">Обработка импорта…</Typography>}
            {page.error && <Alert severity="error">{page.error}</Alert>}

            <QueryFeedback query={page.categories} />

            {page.preview?.confirmedAt ? (
                <>
                    <Alert severity="success">
                        Импорт завершён. Добавлено операций:{' '}
                        {page.preview.rows.filter((r) => r.transactionId !== null).length}.
                        Повторная загрузка этого файла не создаст новую партию.
                    </Alert>
                    <Button component={Link} to="/transactions">
                        К операциям
                    </Button>
                </>
            ) : (
                page.preview && (
                    <>
                        <Typography>
                            До подтверждения операции не добавляются в историю. Проверьте даты,
                            суммы, категории и переводы.
                        </Typography>
                        {page.rows.map((row) => (
                            <StatementRowEditor
                                key={row.id}
                                row={row}
                                categories={page.categories.data ?? []}
                                busy={page.busy}
                                onChange={(patch) => page.update(row.id, patch)}
                            />
                        ))}
                        <Typography>
                            Выбрано: {page.selected.length} из {page.rows.length}. Доходы:{' '}
                            {Number.isFinite(page.income)
                                ? formatMoney(page.income)
                                : 'проверьте суммы'}
                            , расходы:{' '}
                            {Number.isFinite(page.expenses)
                                ? formatMoney(page.expenses)
                                : 'проверьте суммы'}
                            .
                        </Typography>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                            <Button disabled={page.busy} onClick={page.cancel}>
                                Отменить импорт
                            </Button>
                            <Button
                                variant="contained"
                                disabled={page.busy || !page.categories.data}
                                onClick={page.beginConfirm}
                            >
                                Проверить и сохранить
                            </Button>
                        </Stack>
                    </>
                )
            )}

            {page.review && page.preview && (
                <ConfirmActionDialog
                    title="Сохранить выбранные операции?"
                    description={`Будут добавлены ${page.selected.length} операций. Доходы: ${formatMoney(page.income)}, расходы: ${formatMoney(page.expenses)}. Невыбранные строки будут пропущены.`}
                    label="Подтвердить импорт"
                    busy={page.busy}
                    onClose={() => page.setReview(false)}
                    onConfirm={() => void page.confirm()}
                />
            )}
        </Stack>
    );
}
