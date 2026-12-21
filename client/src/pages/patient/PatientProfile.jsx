import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit3, Save, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { patientProfileSchema } from '../../validations/schemas';
import { getInitials, formatDate } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { FormField, Input, Select, Textarea } from '../../components/forms/FormControls';

export function PatientProfile() {
  const { user, updateSessionUser } = useAuth();
  const { patients, updatePatientProfile } = useAppData();
  const patient = patients.find((p) => p.id === (user?.entityId || 'PAT-1001')) || patients[0];
  const [editing, setEditing] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(patientProfileSchema),
    values: {
      name: patient?.name || '',
      dob: patient?.dob || '',
      gender: patient?.gender || 'Other',
      bloodGroup: patient?.bloodGroup || 'O+',
      phone: patient?.phone || '',
      email: patient?.email || '',
      emergencyContactName: patient?.emergencyContactName || '',
      emergencyContactPhone: patient?.emergencyContactPhone || '',
      address: patient?.address || '',
    },
  });

  if (!patient) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-[#64748B]">
        Loading patient profile...
      </div>
    );
  }

  const onSubmit = (values) => {
    const birthYear = Number(values.dob.split('-')[0]);
    const age = birthYear ? Math.max(0, new Date().getFullYear() - birthYear) : patient.age;
    updatePatientProfile(patient.id, { ...values, age });
    updateSessionUser({ name: values.name, email: values.email });
    setEditing(false);
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Patient Portal', to: '/patient' }, { label: 'My Profile' }]} />

      <Card>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#16324F] text-xl font-bold text-white">
              {getInitials(patient.name)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-[#16324F]">{patient.name}</h2>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-[#0D9488] border border-teal-200">
                  {patient.id}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                {patient.age} Years • {patient.gender} • Blood Group{' '}
                <strong className="text-[#DC2626]">{patient.bloodGroup}</strong>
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
          <CardHeader title="Update Personal & Emergency Information" />
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField label="Full Name" error={errors.name?.message} required>
                <Input {...register('name')} />
              </FormField>
              <FormField label="Date of Birth" error={errors.dob?.message} required>
                <Input type="date" {...register('dob')} />
              </FormField>
              <FormField label="Gender" error={errors.gender?.message} required>
                <Select {...register('gender')}>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </Select>
              </FormField>
              <FormField label="Blood Group" error={errors.bloodGroup?.message} required>
                <Select {...register('bloodGroup')}>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Phone Number" error={errors.phone?.message} required>
                <Input {...register('phone')} />
              </FormField>
              <FormField label="Email Address" error={errors.email?.message} required>
                <Input type="email" {...register('email')} />
              </FormField>
              <FormField label="Emergency Contact Name" error={errors.emergencyContactName?.message} required>
                <Input {...register('emergencyContactName')} />
              </FormField>
              <FormField label="Emergency Contact Phone" error={errors.emergencyContactPhone?.message} required>
                <Input {...register('emergencyContactPhone')} />
              </FormField>
            </div>
            <FormField label="Residential Address" error={errors.address?.message} required>
              <Textarea rows={2} {...register('address')} />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="submit">
                <Save className="h-4 w-4" />
                Save Changes
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Personal & Contact Details" />
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-xs text-[#64748B]">Date of Birth</dt>
                <dd className="font-semibold text-[#1E293B]">{formatDate(patient.dob)}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Age / Gender</dt>
                <dd className="font-semibold text-[#1E293B]">
                  {patient.age} yrs • {patient.gender}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Phone</dt>
                <dd className="font-semibold text-[#1E293B]">{patient.phone}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Email</dt>
                <dd className="font-semibold text-[#1E293B]">{patient.email}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#64748B]">Address</dt>
                <dd className="font-semibold text-[#1E293B]">{patient.address}</dd>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader title="Emergency & Clinical Baseline" />
            <dl className="space-y-3 text-sm">
              <div className="rounded-xl bg-red-50/70 border border-red-200/70 p-3.5">
                <dt className="text-xs font-semibold text-[#DC2626]">Emergency Contact</dt>
                <dd className="mt-1 font-bold text-[#16324F]">{patient.emergencyContactName}</dd>
                <dd className="text-xs text-[#64748B]">{patient.emergencyContactPhone}</dd>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs text-[#64748B]">Known Allergies</dt>
                  <dd className="mt-1 font-semibold text-[#1E293B]">
                    {patient.allergies?.join(', ') || 'None'}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs text-[#64748B]">Chronic Conditions</dt>
                  <dd className="mt-1 font-semibold text-[#1E293B]">
                    {patient.chronicConditions?.join(', ') || 'None'}
                  </dd>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#64748B] pt-1">
                <ShieldCheck className="h-4 w-4 text-[#0D9488]" />
                Demo patient records stay in memory and are never written to localStorage.
              </div>
            </dl>
          </Card>
        </div>
      )}
    </div>
  );
}
