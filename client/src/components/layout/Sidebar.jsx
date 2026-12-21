import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import { USE_MOCK_API } from '../../api/axiosClient';
import { Logo } from '../common/Logo';
import { cn } from '../../utils/cn';

export function Sidebar({ portalName, navItems = [], open, onClose }) {
  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#16324F] text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <Logo light />
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-slate-300 hover:bg-white/10 lg:hidden cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-5 py-3 border-b border-white/10">
        <span className="inline-flex items-center rounded-md bg-[#0D9488]/20 px-2.5 py-1 text-[11px] font-semibold text-teal-200 border border-[#0D9488]/30">
          {portalName}
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-[#0D9488] text-white shadow-xs'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                )
              }
            >
              {Icon && <Icon className="h-4 w-4 shrink-0" />}
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4 text-[11px] text-slate-400">
        <p className="font-semibold text-slate-200">NirogSetu Platform</p>
        <p className="mt-0.5">{USE_MOCK_API ? 'Frontend Demo Mode' : 'Live Backend Connected'}</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 no-print">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]" onClick={onClose} />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
