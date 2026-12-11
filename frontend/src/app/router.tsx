import { Box } from '@mui/material';
import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';

import AccountPage from '../pages/AccountPage/AccountPage';
import NotFoundPage from '../pages/NotFoundPage/NotFoundPage';
import ProtectedRoute from './layouts/ProtectedRoute';

const DashboardPage = lazy(() => import('../pages/DashboardPage/DashboardPage'));
const GoalsPage = lazy(() => import('../pages/GoalsPage/GoalsPage'));
const PaymentsPage = lazy(() => import('../pages/PaymentsPage/PaymentsPage'));
const StatementImportPage = lazy(() => import('../pages/StatementImportPage/StatementImportPage'));
const SettingsPage = lazy(() => import('../pages/SettingsPage/SettingsPage'));
const CategoriesPage = lazy(() => import('../pages/CategoriesPage/CategoriesPage'));
const TransactionsPage = lazy(() => import('../pages/TransactionsPage/TransactionsPage'));
const LimitsPage = lazy(() => import('../pages/LimitsPage/LimitsPage'));
const WorkspaceLayout = lazy(() => import('./layouts/WorkspaceLayout'));

export default function AppRouter() {
    return (
        <>
            <Routes>
                <Route path="/login" element={<AccountPage key="login" />} />
                <Route path="/register" element={<AccountPage key="register" registration />} />
                <Route element={<ProtectedRoute />}>
                    <Route
                        element={
                            <Suspense
                                fallback={
                                    <Box role="status" sx={{ p: 2 }}>
                                        Загрузка…
                                    </Box>
                                }
                            >
                                <WorkspaceLayout />
                            </Suspense>
                        }
                    >
                        <Route index element={<DashboardPage />} />
                        <Route path="transactions" element={<TransactionsPage />} />
                        <Route path="transactions/import" element={<StatementImportPage />} />
                        <Route path="categories" element={<CategoriesPage />} />
                        <Route path="limits" element={<LimitsPage />} />
                        <Route path="settings" element={<SettingsPage />} />
                        <Route path="goals" element={<GoalsPage />} />
                        <Route path="recurring" element={<PaymentsPage />} />
                        <Route path="*" element={<NotFoundPage />} />
                    </Route>
                </Route>
            </Routes>
        </>
    );
}
