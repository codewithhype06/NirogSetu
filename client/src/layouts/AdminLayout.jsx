import {
  BarChart3,
  Building2,
  CalendarRange,
  FlaskConical,
  LayoutDashboard,
  Stethoscope,
  Users,
} from 'lucide-react';
import { PortalShell } from '../components/layout/PortalShell';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { label: 'Admin Dashboard', to: '/admin', end: true, icon: LayoutDashboard },
  { label: 'Doctor Management', to: '/admin/doctors', icon: Stethoscope },
  { label: 'Patient Management', to: '/admin/patients', icon: Users },
  { label: 'Lab Staff', to: '/admin/staff', icon: FlaskConical },
  { label: 'Departments', to: '/admin/departments', icon: Building2 },
  { label: 'Appointments', to: '/admin/appointments', icon: CalendarRange },
  { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
];

export function AdminLayout() {
  const { user } = useAuth();
  return (
    <PortalShell
      portalName="Hospital Admin"
      headerTitle="NirogSetu Multi-Speciality Hospital"
      headerSubtitle={user?.subtitle || 'Hospital Operations & Resource Administration'}
      navItems={NAV_ITEMS}
      headerRightSlot={
        <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-[#16324F]">
          <Building2 className="h-3.5 w-3.5 text-[#0D9488]" />
          NS-BLR-01
        </span>
      }
    />
  );
}
