import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { forgotPasswordSchema } from '../../validations/schemas';
import { authService } from '../../services/authService';
import { Logo } from '../../components/common/Logo';
import { Button } from '../../components/common/Button';
import { FormField, Input } from '../../components/forms/FormControls';

export function ForgotPasswordPage() {
  const [sentMessage, setSentMessage] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async ({ email }) => {
    const res = await authService.requestPasswordReset(email);
    setSentMessage(res.message);
    toast.success('Password reset instructions simulated');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <Logo showTagline />
        <h1 className="mt-6 text-xl font-bold text-[#16324F]">Reset Demo Passkey</h1>
        <p className="mt-1 text-xs text-[#64748B]">
          Enter your email to simulate a password recovery notification.
        </p>

        {sentMessage ? (
          <div className="mt-6 rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-[#16324F] space-y-2">
            <div className="flex items-center gap-2 font-bold text-[#0D9488]">
              <MailCheck className="h-4 w-4" />
              Reset Simulated
            </div>
            <p>{sentMessage}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <FormField label="Registered Email" error={errors.email?.message} required>
              <Input type="email" placeholder="patient@nirogsetu.demo" {...register('email')} />
            </FormField>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              Send Recovery Link
            </Button>
          </form>
        )}

        <div className="mt-5 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
