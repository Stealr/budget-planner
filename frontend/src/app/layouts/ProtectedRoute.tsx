import { Navigate, Outlet, useLocation } from 'react-router';

import { useAuth } from '../../contexts/auth/useAuth';

export default function ProtectedRoute() {
    const { session } = useAuth();

    const location = useLocation();

    if (!session) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location.pathname + location.search + location.hash }}
            />
        );
    }

    return <Outlet />;
}
