import { useState, useRef, useEffect } from 'react';
import { ChevronDown, LogOut, UserCircle, ArrowLeftRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/formatters';

const ROLE_HOME = {
  patient: '/patient',
  doctor: '/doctor',
  lab: '/lab',
  admin: '/admin',
  superadmin: '/super-admin',
};

export function ProfileDropdown() {
  const { user, logout, login, demoAccounts } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  if (!user) return null;

  const handleQuickSwitch = async (acc) => {
    await login({ role: acc.role, email: acc.email });
    setOpen(false);
    navigate(ROLE_HOME[acc.role] || '/');
  };

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/login');
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1.5 pl-2 pr-3 hover:bg-slate-50 cursor-pointer"
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#16324F] text-xs font-bold text-white">
          {getInitials(user.name)}
        </div>
        <div className="hidden text-left sm:block">
          <p className="text-xs font-semibold text-[#16324F] leading-tight">{user.name}</p>
          <p className="text-[10px] font-medium text-[#64748B] leading-tight">{user.roleLabel}</p>
        </div>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl z-50">
          <div className="border-b border-slate-100 px-3 py-2.5">
            <p className="text-xs font-semibold text-[#16324F]">{user.name}</p>
            <p className="text-[11px] text-[#64748B] truncate">{user.email}</p>
            <span className="mt-1 inline-block rounded-md bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-[#0D9488]">
              {user.roleLabel} Demo
            </span>
          </div>

          {(user.role === 'patient' || user.role === 'doctor') && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate(user.role === 'patient' ? '/patient/profile' : '/doctor/profile');
              }}
              className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#1E293B] hover:bg-slate-50 cursor-pointer"
            >
              <UserCircle className="h-4 w-4 text-[#64748B]" />
              My Profile
            </button>
          )}

          <div className="mt-1 border-t border-slate-100 pt-1.5">
            <p className="flex items-center gap-1.5 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <ArrowLeftRight className="h-3 w-3" />
              Switch Demo Portal
            </p>
            {demoAccounts.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => handleQuickSwitch(acc)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                  acc.role === user.role
                    ? 'bg-teal-50 font-semibold text-[#0D9488]'
                    : 'text-[#1E293B] hover:bg-slate-50'
                }`}
              >
                <span>{acc.roleLabel}</span>
                <span className="text-[10px] text-[#64748B]">{acc.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>

          <div className="mt-1 border-t border-slate-100 pt-1">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
