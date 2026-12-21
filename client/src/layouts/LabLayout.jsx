import {
  ClipboardCheck,
  FileUp,
  FlaskConical,
  History,
  LayoutDashboard,
  TestTube2,
} from 'lucide-react';
import { PortalShell } from '../components/layout/PortalShell';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { label: 'Lab Dashboard', to: '/lab', end: true, icon: LayoutDashboard },
  { label: 'Test Requests', to: '/lab/requests', icon: ClipboardCheck },
  { label: 'Sample Management', to: '/lab/samples', icon: TestTube2 },
  { label: 'Report Upload', to: '/lab/reports', icon: FileUp },
  { label: 'Report History', to: '/lab/history', icon: History },
];

export function LabLayout() {
  const { user } = useAuth();
  return (
    <PortalShell
      portalName="Laboratory Portal"
      headerTitle="Central Diagnostics Workspace"
      headerSubtitle={user?.subtitle || 'Sample Tracking & Verified Report Delivery'}
      navItems={NAV_ITEMS}
      headerRightSlot={
        <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0D9488] border border-teal-200">
          <FlaskConical className="h-3.5 w-3.5" />
          NABL Demo Lab
        </span>
      }
    />
  );
}
