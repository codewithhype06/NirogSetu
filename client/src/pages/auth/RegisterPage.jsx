import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, UserPlus } from 'lucide-react';
import { registerSchema } from '../../validations/schemas';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME } from '../../utils/roles';
import { Logo } from '../../components/common/Logo';
import { Button } from '../../components/common/Button';
import { FormField, Input, Select } from '../../components/forms/FormControls';

export function RegisterPage() {
  const { register: registerUser, isLiveMode } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: 'patient',
    },
  });

  const onSubmit = async (values) => {
    if (isLiveMode && values.password.length < 10) {
      toast.error('Password must be at least 10 characters in live mode.');
      return;
    }
    try {
      const user = await registerUser(values);
      toast.success(
        isLiveMode
          ? `Patient account created for ${user.name}`
          : `Demo account created for ${user.name}`
      );
      navigate(ROLE_HOME[user.role] || '/patient');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <Logo showTagline />
        <h1 className="mt-6 text-xl font-bold text-[#16324F]">
          {isLiveMode ? 'Create Patient Account' : 'Create NirogSetu Demo Account'}
        </h1>
        <p className="mt-1 text-xs text-[#64748B]">
          {isLiveMode
            ? 'Public self-registration is restricted to Patient accounts. Staff accounts are provisioned by administrators.'
            : 'Simulated registration for frontend walkthroughs. No backend database is written.'}
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <FormField label="Full Name" error={errors.name?.message} required>
            <Input placeholder="e.g. Rohan Sharma" {...register('name')} />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Email Address" error={errors.email?.message} required>
              <Input type="email" placeholder="rohan@demo.in" {...register('email')} />
            </FormField>
            <FormField label="Phone Number" error={errors.phone?.message} required>
              <Input placeholder="+91 98450 00000" {...register('phone')} />
            </FormField>
          </div>

          {!isLiveMode && (
            <FormField label="Account Role" error={errors.role?.message} required>
              <Select {...register('role')}>
                <option value="patient">Patient</option>
                <option value="doctor">Doctor</option>
                <option value="lab">Laboratory Staff</option>
              </Select>
            </FormField>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label={isLiveMode ? 'Password' : 'Passkey'}
              error={errors.password?.message}
              hint={isLiveMode ? 'Minimum 10 characters' : undefined}
              required
            >
              <Input
                type="password"
                placeholder={isLiveMode ? 'Min 10 characters' : 'Min 6 characters'}
                {...register('password')}
              />
            </FormField>
            <FormField
              label={isLiveMode ? 'Confirm Password' : 'Confirm Passkey'}
              error={errors.confirmPassword?.message}
              required
            >
              <Input type="password" placeholder="Repeat password" {...register('confirmPassword')} />
            </FormField>
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
            <UserPlus className="h-4 w-4" />
            {isSubmitting
              ? 'Creating account...'
              : isLiveMode
                ? 'Register Patient Account'
                : 'Create Demo Account'}
          </Button>
        </form>

        <div className="mt-5 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
