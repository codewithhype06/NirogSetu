import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';

const ROLE_HOME = {
  patient: '/patient',
  doctor: '/doctor',
  lab: '/lab',
  admin: '/admin',
  superadmin: '/super-admin',
};

export function NotFoundPage() {
  const { user } = useAuth();
  const home = user ? ROLE_HOME[user.role] || '/login' : '/login';

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-[#0D9488]">
          <Compass className="h-7 w-7" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-widest text-[#0D9488]">404 Error</p>
        <h1 className="mt-1 text-2xl font-bold text-[#16324F]">Page Not Found</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          The NirogSetu route you requested does not exist or has been moved.
        </p>
        <div className="mt-6">
          <Link to={home}>
            <Button>Go Back Home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
