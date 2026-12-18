import { Card, CardContent, Stack, Typography } from '@mui/material';

import { formatMoney } from '../utils/format';

export default function MoneySummary({ values }: { values: [string, number][] }) {
    return (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ flexWrap: 'wrap' }}>
            {values.map(([label, amount]) => (
                <Card key={label} sx={{ flex: 1, minWidth: 140 }}>
                    <CardContent>
                        <Typography color="text.secondary">{label}</Typography>
                        <Typography variant="h3" sx={{ overflowWrap: 'anywhere' }}>
                            {formatMoney(amount)}
                        </Typography>
                    </CardContent>
                </Card>
            ))}
        </Stack>
    );
}
