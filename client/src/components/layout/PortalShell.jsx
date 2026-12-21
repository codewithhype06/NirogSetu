import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export function PortalShell({ portalName, headerTitle, headerSubtitle, navItems, headerRightSlot }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { dataError, refreshAll, dataLoading, isLiveMode } = useAppData();

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Sidebar
        portalName={portalName}
        navItems={navItems}
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <Header
          title={headerTitle}
          subtitle={headerSubtitle}
          onMenuClick={() => setMobileOpen(true)}
          rightSlot={headerRightSlot}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {isLiveMode && dataError && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-[#DC2626]">
              <span className="flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {dataError}
              </span>
              <button
                type="button"
                onClick={refreshAll}
                disabled={dataLoading}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 font-semibold hover:bg-red-100 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
