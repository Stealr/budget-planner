import { randomUUID } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';

const password = 'TestPassword123!';

async function register(page: Page) {
    const email = `final-${randomUUID()}@example.com`;
    await page.goto('/register');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Пароль').fill(password);
    await page.getByRole('button', { name: 'Создать аккаунт' }).click();
    await expect(page.getByRole('heading', { name: 'Вход', exact: true })).toBeVisible();
    await page.getByLabel('Пароль').fill(password);
    await page.getByRole('button', { name: 'Войти', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Дашборд', exact: true })).toBeVisible();
    const token = await page.evaluate(
        () => JSON.parse(sessionStorage.getItem('studbudget.session')!).accessToken as string,
    );

    return { Authorization: `Bearer ${token}` };
}

async function select(page: Page, name: string, value: string) {
    await page.getByRole('combobox', { name, exact: true }).click();
    await page.getByRole('option', { name: value, exact: true }).click();
}

function statementPdf() {
    const text =
        'BT /F1 10 Tf 30 780 Td (DATE;DESCRIPTION;AMOUNT;TYPE;CATEGORY) Tj 0 -18 Td (11.12.2026;Demo purchase;123.45;EXPENSE;Unknown) Tj ET';
    const objects = [
        '<< /Type /Catalog /Pages 2 0 R >>',
        '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        `<< /Length ${Buffer.byteLength(text)} >>\nstream\n${text}\nendstream`,
    ];
    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach((value, i) => {
        offsets.push(Buffer.byteLength(pdf));
        pdf += `${i + 1} 0 obj\n${value}\nendobj\n`;
    });
    const xref = Buffer.byteLength(pdf);
    pdf += `xref\n0 6\n0000000000 65535 f \n${offsets
        .slice(1)
        .map((n) => `${String(n).padStart(10, '0')} 00000 n \n`)
        .join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;

    return Buffer.from(pdf);
}

test('источники, сводки, цели, платежи, импорт и удаление аккаунта на настоящем API', async ({
    page,
}) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const headers = await register(page);
    const categories = await (await page.request.get('/api/v1/categories', { headers })).json();
    const food = categories.find((c: { name: string }) => c.name === 'Еда');
    const income = categories.find((c: { type: string }) => c.type === 'INCOME');
    expect(
        (
            await page.request.post('/api/v1/transactions', {
                headers,
                data: {
                    amount: 10000,
                    type: 'INCOME',
                    source: 'CASH',
                    categoryId: income.id,
                    description: 'Seed income',
                    transactionDate: '2026-12-11',
                },
            })
        ).ok(),
    ).toBe(true);

    await page.goto('/transactions');
    await page.getByRole('button', { name: 'Добавить операцию' }).click();
    await page.getByLabel('Сумма, ₽').fill('80');
    await page.getByLabel('Дата', { exact: true }).fill('2026-12-11');
    await select(page, 'Категория', 'Еда');
    await select(page, 'Источник', 'Наличные');
    await page.getByLabel('Комментарий').fill('Cash meal');
    await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
    await expect(page.getByRole('cell', { name: 'Cash meal', exact: true })).toBeVisible();
    await select(page, 'Источник фильтра', 'Наличные');
    await page.getByRole('button', { name: 'Применить фильтры' }).click();
    await expect(page).toHaveURL(/source=CASH/);
    await expect(page.getByText('9 920,00 ₽', { exact: true })).toBeVisible();

    await page.goto('/goals');
    await page.getByLabel('Название цели').fill('Ноутбук');
    await page.getByLabel('Сумма цели, ₽').fill('500');
    await page.getByLabel('Срок цели').fill('2027-01-01');
    await page.getByRole('button', { name: 'Создать цель' }).click();
    await page.getByRole('button', { name: 'Пополнить Ноутбук' }).click();
    const contributionRequests: string[] = [];
    await page.route('**/api/v1/goals/*/contributions/*', async (route) => {
        contributionRequests.push(route.request().url());

        if (contributionRequests.length === 1) {
            expect((await route.fetch()).ok()).toBe(true);
            await route.abort('failed');
        } else await route.continue();
    });
    await page.getByLabel('Пополнение, ₽').fill('100');
    await page.getByRole('button', { name: 'Пополнить', exact: true }).click();
    await expect(page.getByText(/Нет связи с сервером/)).toBeVisible();
    await page.getByRole('button', { name: 'Пополнить', exact: true }).click();
    await expect.poll(() => contributionRequests.length).toBe(2);
    expect(contributionRequests[0]).toBe(contributionRequests[1]);
    await expect(page.getByRole('article', { name: 'Цель Ноутбук' })).toContainText('100,00');

    await page.goto('/recurring');
    await page.getByRole('button', { name: 'Добавить платёж' }).click();
    await page.getByLabel('Название платежа').fill('Подписка');
    await page.getByLabel('Сумма платежа, ₽').fill('20');
    await page.getByLabel('День месяца').fill(String(new Date().getUTCDate()));
    await select(page, 'Категория платежа', 'Еда');
    await select(page, 'Источник платежа', 'Наличные');
    await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
    await page.getByRole('button', { name: 'Подтвердить', exact: true }).click();
    await page.getByRole('button', { name: 'Создать расход', exact: true }).click();
    await expect(page.getByText('Платёж подтверждён. Расход учтён.')).toBeVisible();
    const payments = await (
        await page.request.get('/api/v1/recurring-payments', { headers })
    ).json();
    const dueDate = new Date().toISOString().slice(0, 10);
    const first = await page.request.put(
        `/api/v1/recurring-payments/${payments[0].id}/occurrences/${dueDate}/confirm`,
        { headers },
    );
    const second = await page.request.put(
        `/api/v1/recurring-payments/${payments[0].id}/occurrences/${dueDate}/confirm`,
        { headers },
    );
    expect((await first.json()).transactionId).toBe((await second.json()).transactionId);

    await page.goto('/transactions/import');
    const file = { name: 'statement.pdf', mimeType: 'application/pdf', buffer: statementPdf() };
    await page.getByLabel('PDF выписки').setInputFiles(file);
    await page.getByLabel('Описание операции').fill('Imported purchase');
    await select(page, 'Категория операции', 'Еда');
    await page.getByRole('button', { name: 'Проверить и сохранить' }).click();
    await page.getByRole('button', { name: 'Подтвердить импорт', exact: true }).click();
    await expect(page.getByText(/Импорт завершён/)).toBeVisible();
    await page.getByLabel('PDF выписки').setInputFiles(file);
    await expect(page.getByText(/Импорт завершён/)).toBeVisible();
    const summary = await (
        await page.request.get('/api/v1/transactions/summary', { headers })
    ).json();
    expect(summary.expenses).toBe(223.45);
    await page.goto('/');
    await expect(page.getByText('9 676,55 ₽', { exact: true })).toBeVisible();
    await expect(page.getByText('9 776,55 ₽', { exact: true })).toBeVisible();

    await page.screenshot({
        path: test.info().outputPath('dashboard-desktop.png'),
        fullPage: true,
    });
    await page.goto('/settings');
    await page.getByRole('button', { name: 'Удалить аккаунт', exact: true }).click();
    await page.getByLabel('Текущий пароль').fill('wrong-password');
    await page.getByLabel('Подтверждаю удаление аккаунта и данных').check();
    await page.getByRole('button', { name: 'Удалить навсегда' }).click();
    await expect(page.getByText('Неверный текущий пароль.')).toBeVisible();
    await page.getByLabel('Текущий пароль').fill(password);
    await page.getByRole('button', { name: 'Удалить навсегда' }).click();
    await expect(page.getByRole('heading', { name: 'Вход', exact: true })).toBeVisible();
    expect((await page.request.get('/api/v1/transactions', { headers })).status()).toBe(401);
    expect(errors).toEqual([]);
    expect(food.id).toBeTruthy();
});

test('календарь показывает регулярный платёж при переключении месяцев', async ({ page }) => {
    const headers = await register(page);
    const categories = await (await page.request.get('/api/v1/categories', { headers })).json();
    const expense = categories.find((category: { type: string }) => category.type === 'EXPENSE');
    const today = new Date();
    const dateLabel = today.toISOString().slice(0, 10).split('-').reverse().join('.');
    const payment = await page.request.post('/api/v1/recurring-payments', {
        headers,
        data: {
            name: 'Общежитие',
            amount: 1500,
            source: 'CARD',
            categoryId: expense.id,
            dayOfMonth: today.getUTCDate(),
            remindersEnabled: false,
        },
    });
    expect(payment.ok()).toBe(true);

    await page.goto('/recurring');
    const calendar = page.getByRole('region', { name: 'Календарь платежей' });
    await expect(calendar.getByRole('button', { name: `${dateLabel}, платежей: 1` })).toBeVisible();
    await expect(calendar.getByText('Общежитие', { exact: true }).last()).toBeVisible();
    await expect(calendar.getByText(/1\s500,00\s₽/)).toBeVisible();
    await calendar.getByRole('button', { name: 'Следующий месяц' }).click();
    await expect(calendar.getByRole('button', { name: `${dateLabel}, платежей: 1` })).toHaveCount(
        0,
    );

    const nextMonthEnd = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 2, 0));
    nextMonthEnd.setUTCDate(Math.min(today.getUTCDate(), nextMonthEnd.getUTCDate()));
    const nextDateLabel = nextMonthEnd.toISOString().slice(0, 10).split('-').reverse().join('.');
    await calendar.getByRole('button', { name: `${nextDateLabel}, платежей: 1` }).click();
    await expect(
        calendar.getByRole('heading', { name: `Платежи на ${nextDateLabel}` }),
    ).toBeVisible();
    await expect(calendar.getByText(/1\s500,00\s₽/)).toBeVisible();
});

test('новые страницы помещаются на экране 360 px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const headers = await register(page);
    const categories = await (await page.request.get('/api/v1/categories', { headers })).json();
    const category = categories.find((c: { type: string }) => c.type === 'EXPENSE');
    expect(
        (
            await page.request.post('/api/v1/transactions', {
                headers,
                data: {
                    amount: 125,
                    type: 'EXPENSE',
                    source: 'CARD',
                    categoryId: category.id,
                    description: 'Mobile chart',
                    transactionDate: new Date().toISOString().slice(0, 10),
                },
            })
        ).ok(),
    ).toBe(true);

    for (const [url, title] of [
        ['/', 'Дашборд'],
        ['/transactions', 'Операции'],
        ['/transactions/import', 'Импорт выписки'],
        ['/goals', 'Цели накопления'],
        ['/recurring', 'Регулярные платежи'],
        ['/settings', 'Настройки аккаунта'],
    ]) {
        await page.goto(url);
        await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();

        if (url === '/')
            await expect(page.getByText('Баланс на конец периода', { exact: true })).toBeVisible();

        await page.screenshot({
            path: test.info().outputPath(`mobile-${title}.png`),
            fullPage: true,
        });
        expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        ).toBe(true);
    }
});
