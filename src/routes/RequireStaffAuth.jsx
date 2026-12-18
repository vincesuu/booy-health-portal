import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function RequireStaffAuth() {
  const { staffSession } = useApp();
  const location = useLocation();
  return staffSession && ['BHW', 'Admin'].includes(staffSession.role)
    ? <Outlet />
    : <Navigate to="/admin" replace state={{ from: location.pathname + location.search }} />;
}
