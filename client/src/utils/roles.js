const BACKEND_TO_FRONTEND_ROLE = {
  patient: 'patient',
  doctor: 'doctor',
  lab: 'lab',
  hospital_admin: 'admin',
  super_admin: 'superadmin',
  admin: 'admin',
  superadmin: 'superadmin',
};

const ROLE_LABELS = {
  patient: 'Patient',
  doctor: 'Doctor',
  lab: 'Laboratory Staff',
  admin: 'Hospital Admin',
  superadmin: 'Super Admin',
};

export const ROLE_HOME = {
  patient: '/patient',
  doctor: '/doctor',
  lab: '/lab',
  admin: '/admin',
  superadmin: '/super-admin',
};

export function normalizeRole(role) {
  return BACKEND_TO_FRONTEND_ROLE[role] || 'patient';
}

export function getRoleLabel(role) {
  const normalized = normalizeRole(role);
  return ROLE_LABELS[normalized] || role;
}

export function normalizeUser(rawUser) {
  if (!rawUser) return null;
  const role = normalizeRole(rawUser.role);
  return {
    ...rawUser,
    id: rawUser.id || rawUser._id,
    backendRole: rawUser.role,
    role,
    roleLabel: rawUser.roleLabel || getRoleLabel(role),
    hospitalId: rawUser.hospitalId || rawUser.hospital || null,
    entityId: rawUser.entityId || rawUser.profileId || rawUser.id || rawUser._id,
    subtitle: rawUser.subtitle || `${getRoleLabel(role)} Account`,
  };
}
