import {
    Alert,
    Button,
    Card,
    CardContent,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Stack,
    TextField,
    Typography,
} from '@mui/material';

import QueryFeedback from '../../components/QueryFeedback';
import { apiErrorMessage } from '../../utils/apiError';
import GoalCard from './components/GoalCard';
import { useGoalsPage } from './hooks/useGoalsPage';

export default function GoalsPage() {
    const page = useGoalsPage();

    return (
        <Stack spacing={3} sx={{ maxWidth: 1000, mx: 'auto' }}>
            <Typography component="h1" variant="h1">
                Цели накопления
            </Typography>
            {page.notice && <Alert severity="success">{page.notice}</Alert>}

            <Card>
                <CardContent>
                    <Stack
                        component="form"
                        spacing={2}
                        noValidate
                        onSubmit={page.form.handleSubmit(page.create)}
                    >
                        <Typography component="h2" variant="h2">
                            Новая цель
                        </Typography>
                        <TextField
                            label="Название цели"
                            {...page.form.register('name')}
                            error={!!page.form.formState.errors.name}
                            helperText={page.form.formState.errors.name?.message}
                            disabled={page.creation.isPending}
                        />
                        <TextField
                            label="Сумма цели, ₽"
                            {...page.form.register('amount')}
                            error={!!page.form.formState.errors.amount}
                            helperText={page.form.formState.errors.amount?.message}
                            disabled={page.creation.isPending}
                            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                        />
                        <TextField
                            label="Срок цели"
                            type="date"
                            {...page.form.register('dueDate')}
                            error={!!page.form.formState.errors.dueDate}
                            helperText={page.form.formState.errors.dueDate?.message}
                            slotProps={{ inputLabel: { shrink: true } }}
                            disabled={page.creation.isPending}
                        />
                        {page.creation.isError && (
                            <Alert severity="error">
                                {apiErrorMessage(page.creation.error, 'Не удалось создать цель.')}
                            </Alert>
                        )}
                        <Button
                            type="submit"
                            variant="contained"
                            disabled={page.form.formState.isSubmitting}
                        >
                            Создать цель
                        </Button>
                    </Stack>
                </CardContent>
            </Card>

            <QueryFeedback query={page.query} />

            {page.query.data?.length === 0 && <Alert severity="info">Целей пока нет.</Alert>}
            {page.query.data?.map((goal) => (
                <GoalCard key={goal.id} goal={goal} onContribute={() => page.open(goal)} />
            ))}

            <Dialog
                open={!!page.selected}
                onClose={() => {
                    if (!page.contribution.isPending) page.setSelected(null);
                }}
                fullWidth
                maxWidth="xs"
                aria-labelledby="contribute-title"
            >
                <DialogTitle id="contribute-title">Пополнить цель</DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ pt: 1 }}>
                        <Typography>{page.selected?.name}</Typography>
                        <TextField
                            label="Пополнение, ₽"
                            value={page.amount}
                            onChange={(e) => page.setAmount(e.target.value)}
                            disabled={page.contribution.isPending}
                            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                        />
                        <Typography color="text.secondary">
                            Пополнение резервирует деньги в цели и не считается расходом.
                        </Typography>
                        {page.error && <Alert severity="error">{page.error}</Alert>}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button
                        disabled={page.contribution.isPending}
                        onClick={() => page.setSelected(null)}
                    >
                        Отмена
                    </Button>
                    <Button
                        disabled={page.contribution.isPending}
                        onClick={() => void page.contribute()}
                    >
                        Пополнить
                    </Button>
                </DialogActions>
            </Dialog>
        </Stack>
    );
}
