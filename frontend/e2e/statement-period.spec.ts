import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { test, expect, type Page } from '@playwright/test';

const fixture = (name: string) =>
    fileURLToPath(new URL(`../../backend/src/test/resources/statements/${name}`, import.meta.url));

async function upload(page: Page, name: string) {
    const input = page.getByLabel('PDF выписки');
    await expect(input).toBeEnabled();
    const response = page.waitForResponse(
        (result) =>
            result.url().endsWith('/api/v1/statements') && result.request().method() === 'POST',
    );
    await input.setInputFiles(fixture(name));
    await response;
    await expect(input).toBeEnabled();
}

test('импорт выписки за период сверяет итоги, сохраняет выбор и обнаруживает дубли', async ({
    page,
}) => {
    const password = 'PeriodTest2026!';
    const email = `period-${randomUUID()}@example.com`;
    let headers: { Authorization: string } | undefined;

    try {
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
        headers = { Authorization: `Bearer ${token}` };

        await page.goto('/transactions/import');
        await upload(page, 'sber-period-invalid.pdf');
        await expect(page.getByText(/Суммы распознанных операций не совпали/)).toBeVisible();
        expect(
            (await (await page.request.get('/api/v1/transactions', { headers })).json())
                .totalElements,
        ).toBe(0);

        await upload(page, 'sber-period.pdf');
        await expect(page.getByRole('article')).toHaveCount(3);
        const transfer = page
            .getByRole('article')
            .filter({ hasText: 'Категория банка: Перевод СБП' });
        await expect(transfer.getByRole('alert')).toContainText('Выберите категорию');
        await transfer.getByRole('checkbox', { name: /Импортировать строку/ }).uncheck();
        await expect(page.getByLabel('Дата операции').first()).toHaveValue('2026-12-10');
        await page.getByRole('button', { name: 'Проверить и сохранить' }).click();
        await page.getByRole('button', { name: 'Подтвердить импорт', exact: true }).click();
        await expect(page.getByText(/Импорт завершён. Добавлено операций: 2/)).toBeVisible();

        await upload(page, 'sber-period.pdf');
        await expect(page.getByText(/Импорт завершён. Добавлено операций: 2/)).toBeVisible();
        const summary = await (
            await page.request.get('/api/v1/transactions/summary', { headers })
        ).json();
        expect(summary.expenses).toBe(190.25);
        expect(summary.income).toBe(0);

        await upload(page, 'sber-period-overlap.pdf');
        await expect(page.getByRole('article')).toHaveCount(1);
        await expect(page.getByText(/Возможный дубль. Сравните с историей/)).toBeVisible();
        await expect(
            page.getByRole('checkbox', { name: /Импортировать строку/ }),
        ).not.toBeChecked();
        expect(
            (await (await page.request.get('/api/v1/transactions', { headers })).json())
                .totalElements,
        ).toBe(2);
    } finally {
        if (headers) {
            const deletion = await page.request.delete('/api/v1/account', {
                headers,
                data: { confirmed: true, password },
            });
            expect(deletion.ok()).toBe(true);
        }
    }
});
