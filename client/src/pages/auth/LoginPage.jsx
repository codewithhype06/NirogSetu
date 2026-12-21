import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ShieldCheck, ArrowRight, UserCheck, Database } from 'lucide-react';
import { loginSchema } from '../../validations/schemas';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME } from '../../utils/roles';
import { Logo } from '../../components/common/Logo';
import { Button } from '../../components/common/Button';
import { FormField, Input, Select } from '../../components/forms/FormControls';

export function LoginPage() {
  const { login, demoAccounts, isLiveMode } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      role: 'patient',
      email: isLiveMode ? '' : 'patient@nirogsetu.demo',
      password: isLiveMode ? '' : 'demo-login',
    },
  });

  const onSubmit = async (values) => {
    try {
      const user = await login({
        role: values.role,
        email: values.email,
        password: values.password,
      });
      toast.success(`Signed in as ${user.name} (${user.roleLabel})`);
      navigate(ROLE_HOME[user.role] || '/patient');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDemoLogin = async (account) => {
    setValue('role', account.role);
    setValue('email', account.email);
    setValue('password', 'demo-login');
    const user = await login({ role: account.role, email: account.email });
    toast.success(`Demo login: ${user.name} (${user.roleLabel})`);
    navigate(ROLE_HOME[user.role] || '/patient');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Brand & Platform Summary */}
      <div className="bg-[#16324F] text-white p-8 sm:p-12 lg:w-[44%] flex flex-col justify-between">
        <div>
          <Logo light showTagline />
          <div className="mt-10 space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D9488]/25 px-3 py-1 text-xs font-semibold text-teal-200 border border-[#0D9488]/40">
              {isLiveMode ? <Database className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
              {isLiveMode ? 'Live MERN Backend Connected' : 'Frontend Demo Environment'}
            </span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl leading-tight">
              Unified Paperless Healthcare Coordination
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              Connect patients, doctors, diagnostic laboratories, and hospital administrators in a
              single digital care workflow — from OPD booking and live tokens to prescriptions and
              verified lab reports.
            </p>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 border-t border-white/15 pt-6 text-xs">
          <div>
            <p className="text-lg font-bold text-teal-300">5 Portals</p>
            <p className="text-slate-300">Role-isolated clinical workspaces</p>
          </div>
          <div>
            <p className="text-lg font-bold text-teal-300">End-to-End</p>
            <p className="text-slate-300">Booking → Queue → Rx → Lab Report</p>
          </div>
        </div>
      </div>

      {/* Right Login & Demo Quick Access */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-xl space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="text-xl font-bold text-[#16324F]">Sign in to NirogSetu</h2>
            <p className="mt-1 text-xs text-[#64748B]">
              {isLiveMode
                ? 'Authenticate with your NirogSetu email and password. Your portal is determined by your account role.'
                : 'Select a role or use a one-click demo account below to explore any portal.'}
            </p>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              {!isLiveMode && (
                <FormField label="Select Portal Role" error={errors.role?.message} required>
                  <Select
                    {...register('role')}
                    onChange={(e) => {
                      const role = e.target.value;
                      setValue('role', role);
                      const match = demoAccounts.find((a) => a.role === role);
                      if (match) setValue('email', match.email);
                    }}
                  >
                    <option value="patient">Patient Portal</option>
                    <option value="doctor">Doctor Portal</option>
                    <option value="lab">Laboratory Portal</option>
                    <option value="admin">Hospital Admin Portal</option>
                    <option value="superadmin">Super Admin Portal</option>
                  </Select>
                </FormField>
              )}

              <FormField label="Email Address" error={errors.email?.message} required>
                <Input type="email" placeholder="you@nirogsetu.demo" {...register('email')} />
              </FormField>

              <FormField
                label={isLiveMode ? 'Password' : 'Demo Passkey'}
                error={errors.password?.message}
                hint={
                  isLiveMode
                    ? 'Verified securely against the backend authentication service.'
                    : 'Any 4+ character passkey works in frontend-only demo mode.'
                }
                required
              >
                <Input
                  type="password"
                  placeholder={isLiveMode ? 'Enter your password' : 'Enter demo passkey'}
                  {...register('password')}
                />
              </FormField>

              <div className="flex items-center justify-between text-xs">
                <Link to="/forgot-password" className="font-semibold text-[#0D9488] hover:underline">
                  Forgot password?
                </Link>
                <Link to="/register" className="font-semibold text-[#16324F] hover:underline">
                  {isLiveMode ? 'Create patient account' : 'Create demo account'}
                </Link>
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
                {isSubmitting ? 'Signing in...' : 'Sign In to Portal'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </div>

          {!isLiveMode ? (
            <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[#0D9488]" />
                  <h3 className="text-sm font-bold text-[#16324F]">Demo Accounts (One-Click Access)</h3>
                </div>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#0D9488] border border-teal-200">
                  Mock Auth Only
                </span>
              </div>
              <p className="text-[11px] text-[#64748B] mb-3">
                Frontend-only authentication uses mock session roles for demonstration and does not
                enforce production security.
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {demoAccounts.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => handleDemoLogin(acc)}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition-all hover:border-[#0D9488] hover:shadow-xs cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#16324F]">{acc.roleLabel}</p>
                      <p className="truncate text-[11px] text-[#64748B]">{acc.email}</p>
                    </div>
                    <span className="ml-2 shrink-0 rounded-lg bg-teal-50 px-2 py-1 text-[10px] font-semibold text-[#0D9488]">
                      Enter
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs text-[#64748B]">
              <p className="font-semibold text-[#16324F] mb-1">Synthetic Seeded Accounts</p>
              <p>
                Run <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px]">npm run seed</code> inside{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px]">server/</code> to create demo users for all 5 portals (patient, doctor, lab, admin, superadmin).
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
