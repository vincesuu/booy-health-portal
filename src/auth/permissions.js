const DAILY_PERMISSIONS = ['dashboard', 'appointments', 'patients', 'booking', 'schedule', 'announcements', 'urgent_notice'];

const ROLE_PERMISSIONS = {
  BHW: new Set(DAILY_PERMISSIONS),
  Admin: new Set([...DAILY_PERMISSIONS, 'capacity', 'reports', 'export', 'audit', 'manage_announcements', 'manage_notices']),
};

export function hasPermission(role, permission) {
  return ROLE_PERMISSIONS[role]?.has(permission) === true;
}
