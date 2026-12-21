import {
  Activity,
  CalendarCheck,
  CalendarPlus,
  Clock,
  FileHeart,
  FileText,
  FlaskConical,
  HeartPulse,
  LayoutDashboard,
  Stethoscope,
  User,
  Users,
} from 'lucide-react';
import { PortalShell } from '../components/layout/PortalShell';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/patient', end: true, icon: LayoutDashboard },
  { label: 'Find Doctors', to: '/patient/doctors', icon: Stethoscope },
  { label: 'Book Appointment', to: '/patient/book', icon: CalendarPlus },
  { label: 'My Appointments', to: '/patient/appointments', icon: CalendarCheck },
  { label: 'Live Queue', to: '/patient/queue', icon: Clock },
  { label: 'Health Locker', to: '/patient/locker', icon: FileHeart },
  { label: 'Prescriptions', to: '/patient/prescriptions', icon: FileText },
  { label: 'Lab Reports', to: '/patient/reports', icon: FlaskConical },
  { label: 'Meds & Follow-up', to: '/patient/follow-up', icon: HeartPulse },
  { label: 'Family Profiles', to: '/patient/family', icon: Users },
  { label: 'My Profile', to: '/patient/profile', icon: User },
];

export function PatientLayout() {
  const { user } = useAuth();
  return (
    <PortalShell
      portalName="Patient Portal"
      headerTitle={`Welcome, ${user?.name || 'Patient'}`}
      headerSubtitle="Personal Health Journey • NirogSetu Connected Care"
      navItems={NAV_ITEMS}
      headerRightSlot={
        <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0D9488] border border-teal-200">
          <Activity className="h-3.5 w-3.5" />
          ID: {user?.entityId || 'PAT-1001'}
        </span>
      }
    />
  );
}
