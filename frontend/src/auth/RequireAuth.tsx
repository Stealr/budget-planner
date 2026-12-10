import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './useAuth';

export default function RequireAuth() {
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
