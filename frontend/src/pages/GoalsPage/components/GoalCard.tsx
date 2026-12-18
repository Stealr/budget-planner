import { Box, Button, Card, CardContent, LinearProgress, Stack, Typography } from '@mui/material';

import type { Goal } from '../../../types/goals';
import { formatDate, formatMoney } from '../../../utils/format';

export default function GoalCard({ goal, onContribute }: { goal: Goal; onContribute: () => void }) {
    return (
        <Card component="article" aria-label={`Цель ${goal.name}`}>
            <CardContent>
                <Stack spacing={2}>
                    <Typography component="h2" variant="h2" sx={{ overflowWrap: 'anywhere' }}>
                        {goal.name}
                    </Typography>
                    <Typography>
                        {formatMoney(goal.savedAmount)} из {formatMoney(goal.targetAmount)} к{' '}
                        {formatDate(goal.dueDate)}
                    </Typography>
                    <LinearProgress
                        variant="determinate"
                        value={Math.min(100, Math.max(0, goal.progressPercent))}
                        aria-label={`Прогресс ${goal.name}`}
                    />
                    <Typography>
                        {goal.completed
                            ? 'Цель достигнута'
                            : `Накоплено ${goal.progressPercent.toLocaleString('ru-RU')}%`}
                    </Typography>
                    <Box>
                        <Button variant="outlined" onClick={onContribute}>
                            Пополнить {goal.name}
                        </Button>
                    </Box>
                </Stack>
            </CardContent>
        </Card>
    );
}
