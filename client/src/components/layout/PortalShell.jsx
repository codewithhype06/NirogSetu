import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export function PortalShell({ portalName, headerTitle, headerSubtitle, navItems, headerRightSlot }) {
  const [mobileOpen, setMobileOpen] = useState(false);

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
          <Outlet />
        </main>
      </div>
    </div>
  );
}
