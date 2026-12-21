import {
  CalendarCheck,
  CalendarClock,
  ClipboardList,
  FilePlus2,
  FlaskConical,
  FolderHeart,
  HeartHandshake,
  LayoutDashboard,
  ListOrdered,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { PortalShell } from '../components/layout/PortalShell';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/doctor', end: true, icon: LayoutDashboard },
  { label: 'Patient Queue', to: '/doctor/queue', icon: ListOrdered },
  { label: 'Appointments', to: '/doctor/appointments', icon: CalendarCheck },
  { label: 'Availability', to: '/doctor/availability', icon: CalendarClock },
  { label: 'Digital Consultation', to: '/doctor/consultation', icon: ClipboardList },
  { label: 'Rx Builder', to: '/doctor/prescriptions', icon: FilePlus2 },
  { label: 'Lab Requests', to: '/doctor/lab-requests', icon: FlaskConical },
  { label: 'Patient History', to: '/doctor/patients', icon: FolderHeart },
  { label: 'Care Plans', to: '/doctor/care-plans', icon: HeartHandshake },
  { label: 'My Profile', to: '/doctor/profile', icon: UserCheck },
];

export function DoctorLayout() {
  const { user } = useAuth();
  return (
    <PortalShell
      portalName="Doctor Portal"
      headerTitle={user?.name || 'Doctor Workspace'}
      headerSubtitle={user?.subtitle || 'Clinical OPD & Patient Care Workspace'}
      navItems={NAV_ITEMS}
      headerRightSlot={
        <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-[#16324F]">
          <Stethoscope className="h-3.5 w-3.5 text-[#0D9488]" />
          Cardiology OPD
        </span>
      }
    />
  );
}
