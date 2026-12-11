import '@fontsource-variable/manrope';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import App from './app/App';
import AppProviders from './app/Providers';
import { campusTheme } from './app/theme';

const root = document.getElementById('root');

if (!root) {
    throw new Error('Не найден корневой элемент приложения');
}

createRoot(root).render(
    <StrictMode>
        <AppProviders>
            <ThemeProvider theme={campusTheme}>
                <CssBaseline />
                <BrowserRouter>
                    <App />
                </BrowserRouter>
            </ThemeProvider>
        </AppProviders>
    </StrictMode>,
);
