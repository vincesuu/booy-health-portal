import { Navigate, Outlet } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { hasPermission } from '../auth/permissions';

export default function RequirePermission({ permission }) {
  const { staffSession } = useApp();
  return hasPermission(staffSession?.role, permission)
    ? <Outlet /> : <Navigate to="/admin/dashboard" replace />;
}
