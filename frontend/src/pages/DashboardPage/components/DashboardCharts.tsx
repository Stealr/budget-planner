import { Card, CardContent, Stack, Typography } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { PieChart } from '@mui/x-charts/PieChart';

import type { Dashboard } from '../../../types/dashboard';
import { formatDate, formatMoney } from '../../../utils/format';

export default function DashboardCharts({ data }: { data: Dashboard }) {
    return (
        <>
            <Card>
                <CardContent>
                    <Typography component="h2" variant="h2">
                        Расходы по категориям
                    </Typography>
                    {data.expensesByCategory.length ? (
                        <>
                            <PieChart
                                skipAnimation
                                height={300}
                                series={[
                                    {
                                        data: data.expensesByCategory.map((c) => ({
                                            id: c.categoryId,
                                            label: c.categoryName,
                                            value: c.amount,
                                        })),
                                        valueFormatter: (item) => formatMoney(item.value),
                                    },
                                ]}
                            />
                            <Stack component="ul" sx={{ pl: 2 }}>
                                {data.expensesByCategory.map((c) => (
                                    <Typography component="li" key={c.categoryId}>
                                        {c.categoryName}: {formatMoney(c.amount)}
                                    </Typography>
                                ))}
                            </Stack>
                        </>
                    ) : (
                        <Typography>За выбранный период расходов нет.</Typography>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardContent>
                    <Typography component="h2" variant="h2">
                        Динамика доходов и расходов
                    </Typography>
                    {data.trend.length ? (
                        <BarChart
                            skipAnimation
                            yAxis={[
                                {
                                    width: 75,
                                    valueFormatter: (value: number) =>
                                        Number(value).toLocaleString('ru-RU'),
                                },
                            ]}
                            height={300}
                            xAxis={[
                                {
                                    scaleType: 'band',
                                    data: data.trend.map((p) => formatDate(p.periodStart)),
                                },
                            ]}
                            series={[
                                {
                                    label: 'Доходы',
                                    data: data.trend.map((p) => p.income),
                                    valueFormatter: (value) => formatMoney(value ?? 0),
                                },
                                {
                                    label: 'Расходы',
                                    data: data.trend.map((p) => p.expenses),
                                    valueFormatter: (value) => formatMoney(value ?? 0),
                                },
                            ]}
                        />
                    ) : (
                        <Typography>За выбранный период операций нет.</Typography>
                    )}
                </CardContent>
            </Card>
        </>
    );
}
