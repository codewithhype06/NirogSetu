import { Menu } from 'lucide-react';
import { NotificationDropdown } from './NotificationDropdown';
import { ProfileDropdown } from './ProfileDropdown';

export function Header({ title, subtitle, onMenuClick, rightSlot }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xs sm:px-6 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#16324F] hover:bg-slate-50 lg:hidden cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-base font-bold text-[#16324F] sm:text-lg">{title}</h1>
          {subtitle && <p className="hidden truncate text-xs text-[#64748B] sm:block">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {rightSlot}
        <NotificationDropdown />
        <ProfileDropdown />
      </div>
    </header>
  );
}
