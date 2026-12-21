import {
  BarChart3,
  Building,
  Globe,
  LayoutDashboard,
  Settings,
  UserCog,
} from 'lucide-react';
import { PortalShell } from '../components/layout/PortalShell';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { label: 'Platform Overview', to: '/super-admin', end: true, icon: LayoutDashboard },
  { label: 'Hospitals', to: '/super-admin/hospitals', icon: Building },
  { label: 'Hospital Admins', to: '/super-admin/admins', icon: UserCog },
  { label: 'Platform Analytics', to: '/super-admin/analytics', icon: BarChart3 },
  { label: 'System Settings', to: '/super-admin/settings', icon: Settings },
];

export function SuperAdminLayout() {
  const { user } = useAuth();
  return (
    <PortalShell
      portalName="Super Admin SaaS"
      headerTitle="NirogSetu Platform Control"
      headerSubtitle={user?.subtitle || 'Multi-Hospital Onboarding & Governance'}
      navItems={NAV_ITEMS}
      headerRightSlot={
        <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0D9488] border border-teal-200">
          <Globe className="h-3.5 w-3.5" />
          Platform Cloud
        </span>
      }
    />
  );
}
