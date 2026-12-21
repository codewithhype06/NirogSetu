import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit3, Save, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { doctorProfileSchema } from '../../validations/schemas';
import { formatCurrency, getInitials } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { FormField, Input, Textarea } from '../../components/forms/FormControls';

export function DoctorProfile() {
  const { user, updateSessionUser } = useAuth();
  const { doctors, updateDoctorProfile } = useAppData();
  const doctor = doctors.find((d) => d.id === (user?.entityId || 'DOC-201')) || doctors[0];
  const [editing, setEditing] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(doctorProfileSchema),
    values: {
      name: doctor.name,
      speciality: doctor.speciality,
      qualification: doctor.qualification,
      experience: doctor.experience,
      fee: doctor.fee,
      phone: doctor.phone,
      email: doctor.email,
      bio: doctor.bio,
    },
  });

  const onSubmit = (values) => {
    updateDoctorProfile(doctor.id, { ...values, department: values.speciality });
    updateSessionUser({ name: values.name, email: values.email });
    setEditing(false);
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Doctor Portal', to: '/doctor' }, { label: 'Doctor Profile' }]} />

      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#16324F] text-xl font-bold text-white">
              {getInitials(doctor.name)}
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#16324F]">{doctor.name}</h2>
              <p className="text-xs font-semibold text-[#0D9488]">
                {doctor.speciality} • {doctor.qualification}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                {doctor.experience} Years Experience • Fee: {formatCurrency(doctor.fee)}
              </p>
            </div>
          </div>

          {!editing ? (
            <Button onClick={() => setEditing(true)}>
              <Edit3 className="h-4 w-4" />
              Edit Profile
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={() => {
                reset();
                setEditing(false);
              }}
            >
              <X className="h-4 w-4" />
              Cancel
            </Button>
          )}
        </div>
      </Card>

      {editing ? (
        <Card>
          <CardHeader title="Edit Professional Profile" />
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Doctor Name" error={errors.name?.message} required>
                <Input {...register('name')} />
              </FormField>
              <FormField label="Specialization" error={errors.speciality?.message} required>
                <Input {...register('speciality')} />
              </FormField>
              <FormField label="Qualification" error={errors.qualification?.message} required>
                <Input {...register('qualification')} />
              </FormField>
              <FormField label="Experience (Years)" error={errors.experience?.message} required>
                <Input type="number" {...register('experience')} />
              </FormField>
              <FormField label="Consultation Fee (INR)" error={errors.fee?.message} required>
                <Input type="number" {...register('fee')} />
              </FormField>
              <FormField label="Phone" error={errors.phone?.message} required>
                <Input {...register('phone')} />
              </FormField>
              <FormField label="Email" error={errors.email?.message} required>
                <Input type="email" {...register('email')} />
              </FormField>
            </div>
            <FormField label="Clinical Biography" error={errors.bio?.message}>
              <Textarea rows={3} {...register('bio')} />
            </FormField>
            <div className="flex justify-end">
              <Button type="submit">
                <Save className="h-4 w-4" />
                Save Profile
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <Card>
          <CardHeader title="Profile Details" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
            <div>
              <p className="text-xs text-[#64748B]">Email</p>
              <p className="font-semibold text-[#1E293B]">{doctor.email}</p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Contact Phone</p>
              <p className="font-semibold text-[#1E293B]">{doctor.phone}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-[#64748B]">About</p>
              <p className="mt-1 text-sm text-[#1E293B] leading-relaxed">{doctor.bio}</p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
