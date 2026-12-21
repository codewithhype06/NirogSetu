import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';

const ROLE_HOME = {
  patient: '/patient',
  doctor: '/doctor',
  lab: '/lab',
  admin: '/admin',
  superadmin: '/super-admin',
};

export function UnauthorizedPage() {
  const { user } = useAuth();
  const target = user ? ROLE_HOME[user.role] || '/login' : '/login';

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-[#DC2626]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#16324F]">Portal Access Restricted</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          Your current role ({user?.roleLabel || 'Guest'}) does not have permission to open this
          workspace.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to={target}>
            <Button>
              <ArrowLeft className="h-4 w-4" />
              Return to My Portal
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
