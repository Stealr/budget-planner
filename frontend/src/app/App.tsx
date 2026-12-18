import SessionLifecycle from '../contexts/auth/SessionLifecycle';
import AppRouter from './router';

export default function App() {
    return (
        <>
            <SessionLifecycle />
            <AppRouter />
        </>
    );
}
